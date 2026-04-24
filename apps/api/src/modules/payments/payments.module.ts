import { Module } from '@nestjs/common';

import { CinetPayService } from './cinetpay.service';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { ReceiptService } from './receipt.service';
import { StripeService } from './stripe.service';
import { StripeWebhookController } from './stripe-webhook.controller';

@Module({
  controllers: [PaymentsController, StripeWebhookController],
  providers: [PaymentsService, StripeService, CinetPayService, ReceiptService],
})
export class PaymentsModule {}
