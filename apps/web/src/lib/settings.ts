import { settings as settingsResource, type PublicSettings } from '@alumni/sdk';

import { api } from './api';

let cache: { value: PublicSettings; expires: number } | null = null;

/**
 * Fetch public AppSettings (network name, membership fee, etc.). Cached for 60s.
 * The membership fee is null until voted at the General Assembly (FSD §10).
 */
export async function getPublicSettings(): Promise<PublicSettings> {
  if (cache && cache.expires > Date.now()) return cache.value;
  try {
    const value = await settingsResource(api).public();
    cache = { value, expires: Date.now() + 60_000 };
    return value;
  } catch {
    return {
      networkName: 'Réseau des Alumni 2iE & EIER-ESTHER (Chapitre Côte d\u2019Ivoire)',
      membershipFeeFcfa: null,
      galaTicketFcfa: null,
      privacyPolicyUrl: '/legal/privacy',
      termsUrl: '/legal/terms',
      agValidatedAt: null,
    };
  }
}
