import { Injectable, Logger } from '@nestjs/common';
import type { PaymentPurpose } from '@prisma/client';
import Stripe from 'stripe';

interface CheckoutArgs {
  paymentId: string;
  amountFcfa: number;
  purpose: PaymentPurpose;
  successUrl: string;
  cancelUrl: string;
}

@Injectable()
export class StripeService {
  private readonly logger = new Logger(StripeService.name);
  private readonly stripe = process.env.STRIPE_SECRET_KEY
    ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2025-02-24.acacia' })
    : null;

  async createCheckoutSession(args: CheckoutArgs): Promise<{ id: string; url: string }> {
    if (!this.stripe) {
      this.logger.warn('STRIPE_SECRET_KEY not set - returning mock checkout session');
      return { id: `mock_${args.paymentId}`, url: args.successUrl };
    }

    // FCFA (XOF) is supported by Stripe but with no fractional units.
    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'xof',
            unit_amount: args.amountFcfa,
            product_data: { name: this.label(args.purpose) },
          },
          quantity: 1,
        },
      ],
      client_reference_id: args.paymentId,
      success_url: args.successUrl,
      cancel_url: args.cancelUrl,
      metadata: { paymentId: args.paymentId },
    });
    return { id: session.id, url: session.url ?? args.successUrl };
  }

  verifyWebhook(rawBody: Buffer, signature: string | string[] | undefined): Stripe.Event {
    if (!this.stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
      throw new Error('Stripe not configured');
    }
    return this.stripe.webhooks.constructEvent(
      rawBody,
      Array.isArray(signature) ? signature[0]! : (signature ?? ''),
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  }

  private label(p: PaymentPurpose): string {
    if (p === 'MEMBERSHIP') return 'Annual membership - Alumni 2iE';
    if (p === 'GALA') return 'Gala dinner ticket - Alumni 2iE';
    return 'Alumni 2iE payment';
  }
}
