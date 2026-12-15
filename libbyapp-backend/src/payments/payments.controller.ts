import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaymentWebhookDto } from './dto/payment-webhook.dto';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('webhook')
  @ApiOperation({ summary: 'Process an idempotent verified provider callback' })
  webhook(@Body() input: PaymentWebhookDto) {
    return this.payments.webhook(input);
  }
}
