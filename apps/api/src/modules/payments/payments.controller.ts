import { Body, Controller, Get, HttpCode, Param, Post, Req, Res, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InitPaymentDtoSchema } from '@alumni/types';
import type { InitPaymentDto } from '@alumni/types';
import type { Request, Response } from 'express';

import { getPublicWebUrl } from '../../config/public-url';
import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CinetPayService } from './cinetpay.service';
import { PaymentsService } from './payments.service';

@ApiBearerAuth()
@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly cinetpay: CinetPayService,
  ) {}

  @Post('init')
  @UsePipes(new ZodValidationPipe(InitPaymentDtoSchema))
  init(@CurrentUser() user: RequestUser, @Body() dto: InitPaymentDto) {
    return this.payments.init(user.id, dto as never);
  }

  @Get('history')
  history(@CurrentUser() user: RequestUser) {
    return this.payments.history(user.id);
  }

  @Get(':id/receipt')
  async receipt(@CurrentUser() user: RequestUser, @Param('id') id: string, @Res() res: Response) {
    const all = await this.payments.history(user.id);
    const p = all.find((x) => x.id === id);
    if (!p?.receiptUrl) return res.status(404).send('Receipt not yet available');
    return res.redirect(p.receiptUrl);
  }

  /**
   * CinetPay webhook (public, signature-verified).
   * Stripe webhook is handled in StripeWebhookController which needs raw body.
   */
  @Public()
  @Post('cinetpay/webhook')
  @HttpCode(200)
  async cinetpayWebhook(@Req() req: Request) {
    const rawBody = JSON.stringify(req.body);
    const signature = req.headers['x-token'] as string | undefined;
    const ok = this.cinetpay.verifySignature(rawBody, signature);
    if (!ok && process.env.NODE_ENV === 'production') {
      return { ok: false };
    }

    const transactionId =
      (req.body as { cpm_trans_id?: string; transaction_id?: string }).transaction_id ??
      (req.body as { cpm_trans_id?: string }).cpm_trans_id;
    if (!transactionId) return { ok: false };

    const status = await this.cinetpay.checkStatus(transactionId);
    if (status.status === 'ACCEPTED') {
      await this.payments.markSucceeded(transactionId);
    } else if (status.status === 'REFUSED') {
      await this.payments.markFailed(transactionId, 'CinetPay REFUSED');
    }
    return { ok: true };
  }

  /** Browser callback after CinetPay payment. */
  @Public()
  @Get('cinetpay/return')
  async cinetpayReturn(@Req() req: Request, @Res() res: Response) {
    const transactionId = (req.query.transaction_id as string) ?? '';
    if (transactionId) {
      const status = await this.cinetpay.checkStatus(transactionId);
      if (status.status === 'ACCEPTED') await this.payments.markSucceeded(transactionId);
    }
    const base = getPublicWebUrl();
    return res.redirect(`${base}/payments?return=1`);
  }
}
