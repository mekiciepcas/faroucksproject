'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';

import { settings as settingsResource } from '@alumni/sdk';

import { api } from '@/lib/api';

const KEYS = [
  { key: 'network_name', label: 'Nom du réseau (FSD Note Critique 1)', type: 'text', help: 'Validable en AG.' },
  { key: 'membership_fee_fcfa', label: 'Cotisation annuelle (FCFA) — FSD Note Critique 2', type: 'number', help: 'Laisser vide tant que non voté en AG.' },
  { key: 'gala_ticket_fcfa', label: 'Ticket Gala (FCFA)', type: 'number', help: '' },
  { key: 'privacy_policy_url', label: 'URL politique de confidentialité', type: 'text', help: '' },
  { key: 'terms_url', label: 'URL conditions d\u2019utilisation', type: 'text', help: '' },
  { key: 'ag_validated_at', label: 'Date de validation AG (ISO)', type: 'text', help: '' },
] as const;

export default function AdminSettingsPage() {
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
    mutationFn: (kv: { key: string; value: unknown }) => settingsResource(api).upsert(kv),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings-public'] }),
  });

  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-2xl font-bold">Paramètres globaux</h1>
      <p className="text-sm text-ink-muted">
        Toutes les valeurs dépendantes de l&rsquo;Assemblée Générale sont éditables ici (FSD §10), sans redéploiement.
      </p>

      {KEYS.map((k) => (
        <div key={k.key} className="card flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-64">
            <label className="label" htmlFor={k.key}>{k.label}</label>
            <input
              id={k.key}
              className="input"
              type={k.type}
              value={values[k.key] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [k.key]: e.target.value }))}
            />
            {k.help && <p className="text-xs text-ink-muted mt-1">{k.help}</p>}
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              const raw = values[k.key];
              const value =
                k.type === 'number' ? (raw ? Number(raw) : null) : raw === '' ? null : raw;
              upsert.mutate({ key: k.key, value });
            }}
          >
            <Save className="h-4 w-4" /> Enregistrer
          </button>
        </div>
      ))}
    </div>
  );
}
