import type { AppSettingUpsert } from '@alumni/types';

import type { AlumniClient } from '../client';

export interface PublicSettings {
  networkName: string;
  membershipFeeFcfa: number | null;
  galaTicketFcfa: number | null;
  privacyPolicyUrl: string;
  termsUrl: string;
  agValidatedAt: string | null;
}

export const settings = (c: AlumniClient) => ({
  /** Public, unauthenticated settings consumed by web/mobile to render AG-dependent fields. */
  public: () => c.request<PublicSettings>('settings/public'),
  upsert: (dto: AppSettingUpsert) =>
    c.request<{ ok: true }>('admin/settings', { method: 'PUT', json: dto }),
});
