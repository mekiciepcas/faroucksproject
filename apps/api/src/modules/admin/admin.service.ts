import { Injectable } from '@nestjs/common';
import { stringify as csvStringify } from 'csv-stringify/sync';

import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly mail: MailService,
    private readonly settings: SettingsService,
  ) {}

  async users(args: { page: number; pageSize: number; status?: 'PENDING' | 'ACTIVE' | 'SUSPENDED'; q?: string }) {
    const where = {
      deletedAt: null,
      ...(args.status ? { status: args.status } : {}),
      ...(args.q && args.q.length >= 2
        ? {
            OR: [
              { email: { contains: args.q, mode: 'insensitive' as const } },
              { firstName: { contains: args.q, mode: 'insensitive' as const } },
              { lastName: { contains: args.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip: (args.page - 1) * args.pageSize,
        take: args.pageSize,
        orderBy: { createdAt: 'desc' },
        include: { memberships: { orderBy: { year: 'desc' }, take: 1 } },
      }),
    ]);
    return {
      items: items.map((u) => ({
        id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        status: u.status,
        createdAt: u.createdAt.toISOString(),
        membershipActive: !!(
          u.memberships[0] &&
          u.memberships[0].status === 'ACTIVE' &&
          u.memberships[0].expiresAt > new Date()
        ),
      })),
      page: args.page,
      pageSize: args.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / args.pageSize)),
    };
  }

  async approve(actorId: string, userId: string) {
    const u = await this.prisma.user.update({
      where: { id: userId },
      data: { status: 'ACTIVE' },
    });
    await this.audit(actorId, 'USER_APPROVE', 'user', userId);
    await this.notifications.create(userId, {
      type: 'account_approved',
      title: 'Compte validé',
      body: 'Votre compte a été validé. Bienvenue dans le réseau !',
      targetUrl: '/dashboard',
    });
    await this.mail.send({
      to: u.email,
      subject: 'Bienvenue dans le réseau Alumni 2iE',
      text: 'Votre compte a été validé. Bienvenue !',
      html: `<p>Bonjour ${u.firstName},</p><p>Votre compte a été validé. Vous pouvez désormais accéder à l\'annuaire, aux opportunités et aux événements.</p>`,
    });
    return { ok: true as const };
  }

  async suspend(actorId: string, userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { status: 'SUSPENDED' } });
    await this.audit(actorId, 'USER_SUSPEND', 'user', userId);
    return { ok: true as const };
  }

  async collectionReport() {
    const payments = await this.prisma.payment.findMany({
      where: { status: 'SUCCEEDED' },
      orderBy: { createdAt: 'asc' },
    });
    const totalCollectedFcfa = payments.reduce((sum, p) => sum + p.amount, 0);
    const membershipPaidCount = payments.filter((p) => p.purpose === 'MEMBERSHIP').length;
    const galaTicketsCount = payments.filter((p) => p.purpose === 'GALA').length;
    const pendingPaymentsCount = await this.prisma.payment.count({ where: { status: 'PENDING' } });

    const byMonthMap = new Map<string, { collectedFcfa: number; paymentsCount: number }>();
    for (const p of payments) {
      const key = `${p.createdAt.getUTCFullYear()}-${String(p.createdAt.getUTCMonth() + 1).padStart(2, '0')}`;
      const cur = byMonthMap.get(key) ?? { collectedFcfa: 0, paymentsCount: 0 };
      cur.collectedFcfa += p.amount;
      cur.paymentsCount += 1;
      byMonthMap.set(key, cur);
    }

    return {
      totalCollectedFcfa,
      membershipPaidCount,
      galaTicketsCount,
      pendingPaymentsCount,
      byMonth: Array.from(byMonthMap.entries()).map(([month, v]) => ({ month, ...v })),
    };
  }

  async exportCsv(entity: 'members' | 'payments' | 'opportunities' | 'events'): Promise<string> {
    if (entity === 'members') {
      const rows = await this.prisma.user.findMany({
        where: { deletedAt: null },
        include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
      });
      return csvStringify(
        rows.map((u) => ({
          id: u.id,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          role: u.role,
          status: u.status,
          program: u.profile?.program ?? '',
          graduationYear: u.profile?.graduationYear ?? '',
          country: u.profile?.country ?? '',
          membership: u.memberships[0]?.status ?? 'NONE',
          createdAt: u.createdAt.toISOString(),
        })),
        { header: true },
      );
    }
    if (entity === 'payments') {
      const rows = await this.prisma.payment.findMany({ orderBy: { createdAt: 'desc' } });
      return csvStringify(rows, { header: true });
    }
    if (entity === 'opportunities') {
      const rows = await this.prisma.opportunity.findMany({ orderBy: { createdAt: 'desc' } });
      return csvStringify(rows, { header: true });
    }
    const rows = await this.prisma.event.findMany({ orderBy: { startsAt: 'desc' } });
    return csvStringify(rows, { header: true });
  }

  async auditLog(args: { page: number; pageSize: number }) {
    const [total, items] = await this.prisma.$transaction([
      this.prisma.auditLog.count(),
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (args.page - 1) * args.pageSize,
        take: args.pageSize,
      }),
    ]);
    return { items, total, page: args.page, pageSize: args.pageSize, totalPages: Math.max(1, Math.ceil(total / args.pageSize)) };
  }

  /** Update a single AppSetting value (FSD §10 - editable from admin without redeploy). */
  async upsertSetting(actorId: string, key: string, value: unknown) {
    await this.settings.set(key, value, actorId);
    await this.audit(actorId, 'SETTING_UPDATE', 'app_setting', key, { value });
    return { ok: true as const };
  }

  private async audit(actorId: string, action: string, entity: string, entityId: string, meta?: unknown) {
    await this.prisma.auditLog.create({
      data: { actorId, action, entity, entityId, meta: (meta as never) ?? undefined },
    });
  }
}
