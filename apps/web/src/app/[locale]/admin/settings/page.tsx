'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { settings as settingsResource } from '@alumni/sdk';

import { api } from '@/lib/api';

const SETTING_KEYS = [
  {
    key: 'network_name',
    labelKey: 'settingsFieldNetworkName' as const,
    type: 'text' as const,
    helpKey: 'settingsHelpNetworkName' as const,
  },
  {
    key: 'membership_fee_fcfa',
    labelKey: 'settingsFieldMembershipFee' as const,
    type: 'number' as const,
    helpKey: 'settingsHelpMembershipFee' as const,
  },
  {
    key: 'gala_ticket_fcfa',
    labelKey: 'settingsFieldGalaTicket' as const,
    type: 'number' as const,
    helpKey: null,
  },
  {
    key: 'privacy_policy_url',
    labelKey: 'settingsFieldPrivacyUrl' as const,
    type: 'text' as const,
    helpKey: null,
  },
  {
    key: 'terms_url',
    labelKey: 'settingsFieldTermsUrl' as const,
    type: 'text' as const,
    helpKey: null,
  },
  {
    key: 'ag_validated_at',
    labelKey: 'settingsFieldAgValidated' as const,
    type: 'text' as const,
    helpKey: null,
  },
] as const;

export default function AdminSettingsPage() {
  const t = useTranslations('admin');
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['settings-public'],
    queryFn: () => settingsResource(api).public(),
  });

  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (data) {
      setValues({
        network_name: data.networkName,
        membership_fee_fcfa: data.membershipFeeFcfa?.toString() ?? '',
        gala_ticket_fcfa: data.galaTicketFcfa?.toString() ?? '',
        privacy_policy_url: data.privacyPolicyUrl,
        terms_url: data.termsUrl,
        ag_validated_at: data.agValidatedAt ?? '',
      });
    }
  }, [data]);

  const upsert = useMutation({
    mutationFn: (kv: { key: string; value: string | number | boolean | null }) =>
      settingsResource(api).upsert(kv),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings-public'] }),
  });

  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-2xl font-bold">{t('settingsTitle')}</h1>
      <p className="text-sm text-ink-muted">{t('settingsIntro')}</p>

      {SETTING_KEYS.map((k) => (
        <div key={k.key} className="card flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-64">
            <label className="label" htmlFor={k.key}>
              {t(k.labelKey)}
            </label>
            <input
              id={k.key}
              className="input"
              type={k.type}
              value={values[k.key] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [k.key]: e.target.value }))}
            />
            {k.helpKey ? <p className="text-xs text-ink-muted mt-1">{t(k.helpKey)}</p> : null}
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              const raw = values[k.key] ?? '';
              const value: string | number | null =
                k.type === 'number' ? (raw ? Number(raw) : null) : raw === '' ? null : raw;
              upsert.mutate({ key: k.key, value });
            }}
          >
            <Save className="h-4 w-4" /> {t('settingsSave')}
          </button>
        </div>
      ))}
    </div>
  );
}
