import { z } from 'zod';

const PurposeSchema = z.enum(['MEMBERSHIP', 'GALA', 'OTHER']);

export const InitPaymentDtoSchema = z.object({
  purpose: PurposeSchema,
  /** Amount in FCFA (XOF). For Stripe, converted server-side. */
  amountFcfa: z.number().int().min(100),
  provider: z.enum(['STRIPE', 'CINETPAY']),
  /** Required for CinetPay - which mobile money channel. */
  channel: z.enum(['CARD', 'ORANGE', 'MTN', 'WAVE', 'MOOV']).optional(),
  /** Optional event id for gala registrations. */
  eventId: z.string().uuid().optional(),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});
export type InitPaymentDto = z.infer<typeof InitPaymentDtoSchema>;

export const PaymentInitResultSchema = z.object({
  paymentId: z.string().uuid(),
  /** Either a hosted checkout URL (CinetPay/Stripe Checkout) or a Stripe client secret. */
  redirectUrl: z.string().url().nullable(),
  clientSecret: z.string().nullable(),
});
export type PaymentInitResult = z.infer<typeof PaymentInitResultSchema>;

export const PaymentSummarySchema = z.object({
  id: z.string().uuid(),
  purpose: PurposeSchema,
  provider: z.enum(['STRIPE', 'CINETPAY']),
  amount: z.number().int(),
  currency: z.string().length(3),
  status: z.enum(['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED']),
  receiptUrl: z.string().url().nullable(),
  createdAt: z.string().datetime({ offset: true }),
});
export type PaymentSummary = z.infer<typeof PaymentSummarySchema>;
