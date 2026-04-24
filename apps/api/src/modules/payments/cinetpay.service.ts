import { createHmac } from 'crypto';

import { Injectable, Logger } from '@nestjs/common';

interface InitArgs {
  transactionId: string;
  amount: number;
  description: string;
  /** ALL = let CinetPay show all available channels (Orange, MTN, Wave, Moov, Card). */
  channel: 'ALL' | 'ORANGE' | 'MTN' | 'WAVE' | 'MOOV' | 'CARD';
}

interface InitResult {
  transactionId: string;
  checkoutUrl: string;
  raw: Record<string, unknown>;
}

/**
 * CinetPay - West African payment aggregator (Orange Money, MTN, Wave, Moov, cards).
 * https://docs.cinetpay.com/api/1.0-en/
 */
@Injectable()
export class CinetPayService {
  private readonly logger = new Logger(CinetPayService.name);
  private readonly apiKey = process.env.CINETPAY_API_KEY ?? '';
  private readonly siteId = process.env.CINETPAY_SITE_ID ?? '';
  private readonly secret = process.env.CINETPAY_SECRET_KEY ?? '';
  private readonly notifyUrl = process.env.CINETPAY_NOTIFY_URL ?? 'http://localhost:4000/payments/cinetpay/webhook';
  private readonly returnUrl = process.env.CINETPAY_RETURN_URL ?? 'http://localhost:3000/payments/return';

  async initialize(args: InitArgs): Promise<InitResult> {
    if (!this.apiKey || !this.siteId) {
      this.logger.warn('CinetPay not configured - returning mock checkout');
      return {
        transactionId: args.transactionId,
        checkoutUrl: `${this.returnUrl}?transaction_id=${args.transactionId}&mock=1`,
        raw: { mock: true },
      };
    }

    const body = {
      apikey: this.apiKey,
      site_id: this.siteId,
      transaction_id: args.transactionId,
      amount: args.amount,
      currency: 'XOF',
      description: args.description,
      notify_url: this.notifyUrl,
      return_url: this.returnUrl,
      channels: args.channel === 'ALL' ? 'ALL' : args.channel,
    };

    const res = await fetch('https://api-checkout.cinetpay.com/v2/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as { code?: string; data?: { payment_url?: string } };
    if (json.code !== '201' || !json.data?.payment_url) {
      this.logger.error(`CinetPay init failed: ${JSON.stringify(json)}`);
      throw new Error('CinetPay initialization failed');
    }
    return {
      transactionId: args.transactionId,
      checkoutUrl: json.data.payment_url,
      raw: json as Record<string, unknown>,
    };
  }

  /**
   * CinetPay sends an HMAC-SHA256 signature in the `x-token` header.
   * Recompute and compare.
   */
  verifySignature(payload: string, signature: string | undefined): boolean {
    if (!this.secret || !signature) return false;
    const expected = createHmac('sha256', this.secret).update(payload).digest('hex');
    return signature === expected;
  }

  async checkStatus(transactionId: string): Promise<{ status: 'ACCEPTED' | 'REFUSED' | 'PENDING'; raw: Record<string, unknown> }> {
    const body = { apikey: this.apiKey, site_id: this.siteId, transaction_id: transactionId };
    const res = await fetch('https://api-checkout.cinetpay.com/v2/payment/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as { code?: string; data?: { status?: string } };
    let status: 'ACCEPTED' | 'REFUSED' | 'PENDING' = 'PENDING';
    if (json.data?.status === 'ACCEPTED') status = 'ACCEPTED';
    else if (json.data?.status === 'REFUSED') status = 'REFUSED';
    return { status, raw: json as Record<string, unknown> };
  }
}
