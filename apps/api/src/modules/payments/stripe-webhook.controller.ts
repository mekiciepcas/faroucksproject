import { Controller, HttpCode, Logger, Post, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';

import { Public } from '../../common/decorators/public.decorator';
import { PaymentsService } from './payments.service';
import { StripeService } from './stripe.service';

@ApiTags('payments')
@Controller('payments/stripe')
export class StripeWebhookController {
  private readonly logger = new Logger(StripeWebhookController.name);

  constructor(
    private readonly stripe: StripeService,
    private readonly payments: PaymentsService,
  ) {}

  @Public()
  @Post('webhook')
  @HttpCode(200)
  async handle(@Req() req: Request, @Res() res: Response) {
    try {
      const rawBody = (req as Request & { rawBody?: Buffer }).rawBody ?? Buffer.alloc(0);
      const event = this.stripe.verifyWebhook(rawBody, req.headers['stripe-signature']);
      if (event.type === 'checkout.session.completed' || event.type === 'payment_intent.succeeded') {
        const id = (event.data.object as { id?: string; client_reference_id?: string }).id ?? '';
        await this.payments.markSucceeded(id);
      } else if (event.type === 'payment_intent.payment_failed') {
        const id = (event.data.object as { id?: string }).id ?? '';
        await this.payments.markFailed(id, 'Stripe payment_intent.payment_failed');
      }
      return res.json({ ok: true });
    } catch (err) {
      this.logger.error(`Stripe webhook error: ${(err as Error).message}`);
      return res.status(400).json({ ok: false, error: (err as Error).message });
    }
  }
}
