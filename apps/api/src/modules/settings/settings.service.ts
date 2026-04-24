import { Injectable, OnModuleInit } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

const KEYS = {
  networkName: 'network_name',
  membershipFeeFcfa: 'membership_fee_fcfa',
  galaTicketFcfa: 'gala_ticket_fcfa',
  privacyPolicyUrl: 'privacy_policy_url',
  termsUrl: 'terms_url',
  agValidatedAt: 'ag_validated_at',
} as const;

export interface PublicSettings {
  networkName: string;
  /** null until voted at General Assembly (FSD Expert Note 2). */
  membershipFeeFcfa: number | null;
  galaTicketFcfa: number | null;
  privacyPolicyUrl: string;
  termsUrl: string;
  agValidatedAt: string | null;
}

@Injectable()
export class SettingsService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  async onModuleInit() {
    // Idempotently ensure all known settings exist with safe defaults.
    const defaults: Array<{ key: string; value: unknown }> = [
      { key: KEYS.networkName, value: 'Réseau des Alumni 2iE & EIER-ESTHER (Chapitre Côte d\u2019Ivoire)' },
      { key: KEYS.membershipFeeFcfa, value: null },
      { key: KEYS.galaTicketFcfa, value: null },
      { key: KEYS.privacyPolicyUrl, value: '/legal/privacy' },
      { key: KEYS.termsUrl, value: '/legal/terms' },
      { key: KEYS.agValidatedAt, value: null },
    ];
    for (const d of defaults) {
      await this.prisma.appSetting.upsert({
        where: { key: d.key },
        create: { key: d.key, value: d.value as never },
        update: {},
      });
    }
  }

  async get<T = unknown>(key: string): Promise<T | null> {
    const row = await this.prisma.appSetting.findUnique({ where: { key } });
    return (row?.value as T) ?? null;
  }

  async set(key: string, value: unknown, updatedBy?: string): Promise<void> {
    await this.prisma.appSetting.upsert({
      where: { key },
      create: { key, value: value as never, updatedBy },
      update: { value: value as never, updatedBy },
    });
  }

  async public(): Promise<PublicSettings> {
    const all = await this.prisma.appSetting.findMany({
      where: { key: { in: Object.values(KEYS) } },
    });
    const map = new Map(all.map((r) => [r.key, r.value]));
    return {
      networkName: (map.get(KEYS.networkName) as string) ?? 'Alumni Network 2iE & EIER-ESTHER',
      membershipFeeFcfa: (map.get(KEYS.membershipFeeFcfa) as number | null) ?? null,
      galaTicketFcfa: (map.get(KEYS.galaTicketFcfa) as number | null) ?? null,
      privacyPolicyUrl: (map.get(KEYS.privacyPolicyUrl) as string) ?? '/legal/privacy',
      termsUrl: (map.get(KEYS.termsUrl) as string) ?? '/legal/terms',
      agValidatedAt: (map.get(KEYS.agValidatedAt) as string | null) ?? null,
    };
  }
}
