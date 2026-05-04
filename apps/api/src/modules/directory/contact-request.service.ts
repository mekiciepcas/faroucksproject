import { BadRequestException, Injectable } from '@nestjs/common';

import { getPublicWebUrl } from '../../config/public-url';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ContactRequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Masked-email contact flow (FSD §Screen 3).
   * Stores the request, notifies recipient in-app, and sends a relay email
   * containing only the message + reply URL - never the requester's address.
   */
  async create(fromUserId: string, toUserId: string, message: string) {
    if (fromUserId === toUserId) {
      throw new BadRequestException('Cannot contact yourself');
    }
    const recipient = await this.prisma.user.findUnique({
      where: { id: toUserId, deletedAt: null, status: 'ACTIVE' },
    });
    if (!recipient) throw new BadRequestException('Recipient unavailable');

    const cr = await this.prisma.contactRequest.create({
      data: { fromUserId, toUserId, message },
      include: { fromUser: { select: { firstName: true, lastName: true } } },
    });

    await this.notifications.create(toUserId, {
      type: 'contact_request',
      title: `Nouveau message de ${cr.fromUser.firstName} ${cr.fromUser.lastName.charAt(0)}.`,
      body: message.slice(0, 200),
      targetUrl: `/directory/${fromUserId}`,
    });

    const base = getPublicWebUrl();
    await this.mail.send({
      to: recipient.email,
      subject: 'Nouveau message via le réseau Alumni 2iE',
      text: `Vous avez reçu un message de ${cr.fromUser.firstName} ${cr.fromUser.lastName}. Lire et répondre : ${base}/notifications`,
      html: `<p>Vous avez reçu un message de <strong>${cr.fromUser.firstName} ${cr.fromUser.lastName}</strong>.</p><p>"${message.slice(0, 500)}"</p><p><a href="${base}/notifications">Lire et répondre dans l'application</a></p><p style="color:#64748B;font-size:12px">Pour des raisons de confidentialité, l'adresse e-mail de l'expéditeur n'est pas divulguée.</p>`,
    });

    return { id: cr.id };
  }
}
