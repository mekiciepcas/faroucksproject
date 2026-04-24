import type { InitPaymentDto, PaymentInitResult, PaymentSummary } from '@alumni/types';

import type { AlumniClient } from '../client';

export const payments = (c: AlumniClient) => ({
  init: (dto: InitPaymentDto) =>
    c.request<PaymentInitResult>('payments/init', { method: 'POST', json: dto }),
  history: () => c.request<PaymentSummary[]>('payments/history'),
  receipt: (id: string) => `payments/${id}/receipt`,
});
