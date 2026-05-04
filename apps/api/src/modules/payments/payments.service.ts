import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import type { PaymentChannel, PaymentProvider, PaymentPurpose } from '@prisma/client';

import { getPublicWebUrl } from '../../config/public-url';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { StorageService } from '../storage/storage.service';
import { CinetPayService } from './cinetpay.service';
import { ReceiptService } from './receipt.service';
import { StripeService } from './stripe.service';

interface InitArgs {
  purpose: PaymentPurpose;
  amountFcfa: number;
  provider: PaymentProvider;
  channel?: PaymentChannel;
  eventId?: string;
  successUrl?: string;
  cancelUrl?: string;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeService,
    private readonly cinetpay: CinetPayService,
    private readonly settings: SettingsService,
    private readonly mail: MailService,
    private readonly storage: StorageService,
    private readonly receipts: ReceiptService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Initiate a payment.
   * For MEMBERSHIP: amount must match AppSetting.membership_fee_fcfa.
   * Per FSD Expert Note 2, this stays null until AG votes - we reject the request in that case.
   */
  async init(userId: string, args: InitArgs) {
    if (args.purpose === 'MEMBERSHIP') {
      const fee = await this.settings.get<number>('membership_fee_fcfa');
      if (fee == null) {
        throw new BadRequestException({
          code: 'FEE_NOT_SET',
          message: "La cotisation annuelle sera votée à l'Assemblée Générale du 19 septembre 2026.",
        });
      }
      if (args.amountFcfa !== fee) {
        throw new BadRequestException({
          code: 'AMOUNT_MISMATCH',
          message: 'Amount mismatch with current membership fee',
        });
      }
    }
    if (args.purpose === 'GALA') {
      const ticket = await this.settings.get<number>('gala_ticket_fcfa');
      if (ticket == null) {
        throw new BadRequestException({
          code: 'TICKET_NOT_SET',
          message: 'Le tarif du gala sera défini ultérieurement.',
        });
      }
      if (args.amountFcfa !== ticket) {
        throw new BadRequestException({
          code: 'AMOUNT_MISMATCH',
          message: 'Amount mismatch with current gala ticket',
        });
      }
    }

    const payment = await this.prisma.payment.create({
      data: {
        userId,
        provider: args.provider,
        channel: args.channel ?? null,
        amount: args.amountFcfa,
        currency: 'XOF',
        purpose: args.purpose,
        status: 'PENDING',
      },
    });

    if (args.provider === 'STRIPE') {
      const session = await this.stripe.createCheckoutSession({
        paymentId: payment.id,
        amountFcfa: args.amountFcfa,
        purpose: args.purpose,
        successUrl: args.successUrl ?? `${getPublicWebUrl()}/payments/success?id=${payment.id}`,
        cancelUrl: args.cancelUrl ?? `${getPublicWebUrl()}/payments/cancel?id=${payment.id}`,
      });
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { providerRef: session.id },
      });
      return { paymentId: payment.id, redirectUrl: session.url, clientSecret: null };
    }

    if (args.provider === 'CINETPAY') {
      const init = await this.cinetpay.initialize({
        transactionId: payment.id,
        amount: args.amountFcfa,
        description: this.purposeLabel(args.purpose),
        channel: args.channel ?? 'ALL',
      });
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { providerRef: init.transactionId, providerRaw: init.raw as never },
      });
      return { paymentId: payment.id, redirectUrl: init.checkoutUrl, clientSecret: null };
    }

    throw new BadRequestException('Unsupported provider');
  }

  /**
   * Mark payment as succeeded, generate receipt, fulfill purpose
   * (membership creation, event registration, etc.).
   */
  async markSucceeded(providerRef: string) {
    const payment = await this.prisma.payment.findUnique({ where: { providerRef } });
    if (!payment) {
      this.logger.warn(`Webhook: payment not found for providerRef=${providerRef}`);
      return;
    }
    if (payment.status === 'SUCCEEDED') return;

    const user = await this.prisma.user.findUnique({ where: { id: payment.userId } });
    if (!user) return;

    // Fulfillment
    if (payment.purpose === 'MEMBERSHIP') {
      const year = new Date().getFullYear();
      await this.prisma.membership.upsert({
        where: { userId_year: { userId: payment.userId, year } },
        update: {
          status: 'ACTIVE',
          paidAt: new Date(),
          expiresAt: new Date(year + 1, 0, 1),
          amountFcfa: payment.amount,
          paymentId: payment.id,
        },
        create: {
          userId: payment.userId,
          year,
          status: 'ACTIVE',
          paidAt: new Date(),
          expiresAt: new Date(year + 1, 0, 1),
          amountFcfa: payment.amount,
          paymentId: payment.id,
        },
      });
    }

    // Generate PDF receipt
    const pdf = await this.receipts.generate({
      paymentId: payment.id,
      amountFcfa: payment.amount,
      purpose: payment.purpose,
      payerName: `${user.firstName} ${user.lastName}`.trim(),
      payerEmail: user.email,
      provider: payment.provider,
      paidAt: new Date(),
    });
    const receiptUrl = await this.storage.uploadReceipt(pdf, payment.id);

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'SUCCEEDED', receiptUrl },
    });

    await this.mail.send({
      to: user.email,
      subject: 'Reçu de paiement - Alumni 2iE',
      text: `Merci pour votre paiement. Votre reçu : ${receiptUrl}`,
      html: `<p>Merci pour votre paiement.</p><p>Votre reçu PDF : <a href="${receiptUrl}">Télécharger</a></p>`,
      attachments: [
        { filename: `recu-${payment.id}.pdf`, content: pdf, contentType: 'application/pdf' },
      ],
    });

    await this.notifications.create(user.id, {
      type: 'payment_success',
      title: 'Paiement reçu',
      body: `Votre paiement de ${payment.amount} FCFA a été confirmé.`,
      targetUrl: `/payments`,
    });
  }

  async markFailed(providerRef: string, reason: string) {
    await this.prisma.payment.updateMany({
      where: { providerRef },
      data: { status: 'FAILED', failureReason: reason.slice(0, 500) },
    });
  }

  async history(userId: string) {
    const items = await this.prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return items.map((p) => ({
      id: p.id,
      purpose: p.purpose,
      provider: p.provider,
      amount: p.amount,
      currency: p.currency,
      status: p.status,
      receiptUrl: p.receiptUrl,
      createdAt: p.createdAt.toISOString(),
    }));
  }

  private purposeLabel(p: PaymentPurpose): string {
    if (p === 'MEMBERSHIP') return 'Cotisation Alumni 2iE & EIER-ESTHER';
    if (p === 'GALA') return 'Ticket Gala Alumni 2iE';
    return 'Alumni Network 2iE - Paiement';
  }
}
