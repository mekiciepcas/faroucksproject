'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { directory as directoryResource } from '@alumni/sdk';

import { api } from '@/lib/api';

/**
 * Masked-email contact dialog (FSD §Screen 3 / §Expert Note 3).
 * Opens from the Directory "Contact" button. Sends an internal message;
 * never exposes the recipient's email.
 */
export function ContactDialog({
  toUserId,
  toName,
  onClose,
}: {
  toUserId: string;
  toName: string;
  onClose: () => void;
}) {
  const t = useTranslations('contactRequest');
  const tCommon = useTranslations('common');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="card w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-brand-green">{t('title')}</h2>
          <button
            onClick={onClose}
            aria-label={tCommon('close')}
            className="p-1.5 rounded-xl hover:bg-surface-border/50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm text-ink-muted mb-3">
          À <strong>{toName}</strong>. {t('subtitle')}
        </p>

        {done ? (
          <div className="rounded-xl bg-brand-green/10 p-4 text-brand-green">{t('sent')}</div>
        ) : (
          <>
            <textarea
              rows={6}
              className="input resize-none"
              placeholder={t('placeholder')}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            {error && (
              <p role="alert" className="text-sm text-red-600 mt-2">
                {error}
              </p>
            )}
            <button
              type="button"
              className="btn-primary w-full mt-4"
              disabled={submitting || message.trim().length < 20}
              onClick={async () => {
                setError(null);
                setSubmitting(true);
                try {
                  await directoryResource(api).contact({ toUserId, message });
                  setDone(true);
                } catch {
                  setError('Une erreur est survenue.');
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {t('send')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
