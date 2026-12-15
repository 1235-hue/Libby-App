import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PurchaseStatus } from '@prisma/client';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { PaymentWebhookDto, WebhookStatus } from './dto/payment-webhook.dto';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async webhook(input: PaymentWebhookDto) {
    const secret = this.config.get<string>('PAYMENT_WEBHOOK_SECRET')?.trim();
    if (!secret) {
      throw new ServiceUnavailableException(
        'Payment webhook verification is not configured',
      );
    }
    if (!input.signature || !/^[a-f0-9]{64}$/i.test(input.signature)) {
      throw new BadRequestException('Payment callback signature is required');
    }

    const payload = JSON.stringify([
      input.provider,
      input.providerPaymentRef,
      input.status,
      input.amountMinor,
      input.currency,
      input.userId,
      input.publicationId ?? null,
    ]);
    const expected = createHmac('sha256', secret).update(payload).digest();
    const actual = Buffer.from(input.signature, 'hex');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new BadRequestException('Invalid payment callback signature');
    }

    const existing = await this.prisma.paymentRecord.findUnique({
      where: { providerPaymentRef: input.providerPaymentRef },
      include: { purchase: true },
    });
    if (existing) {
      return this.prisma.$transaction(async (tx) => {
        const current = await tx.paymentRecord.findUnique({
          where: { providerPaymentRef: input.providerPaymentRef },
          include: { purchase: true },
        });
        if (!current) {
          throw new BadRequestException('Payment record no longer exists');
        }
        if (
          current.provider !== input.provider ||
          current.amountMinor !== input.amountMinor ||
          current.currency !== input.currency ||
          current.purchase.userId !== input.userId ||
          current.purchase.publicationId !== input.publicationId
        ) {
          throw new BadRequestException(
            'Payment callback does not match the recorded payment',
          );
        }

        if (current.status === input.status) return current.purchase;
        if (!this.canTransition(current.status, input.status)) {
          throw new BadRequestException('Invalid payment status transition');
        }

        const updated = await tx.paymentRecord.updateMany({
          where: { id: current.id, status: current.status },
          data: { status: input.status },
        });
        if (updated.count !== 1) {
          const latest = await tx.paymentRecord.findUnique({
            where: { providerPaymentRef: input.providerPaymentRef },
            include: { purchase: true },
          });
          if (latest?.status === input.status) return latest.purchase;
          throw new BadRequestException('Invalid payment status transition');
        }

        const purchase = await tx.purchase.update({
          where: { id: current.purchaseId },
          data: { status: this.purchaseStatus(input.status) },
        });
        if (input.status === WebhookStatus.REFUNDED) {
          await tx.entitlement.deleteMany({
            where: {
              userId: input.userId,
              publicationId: input.publicationId,
              type: 'PURCHASE',
              sourceId: input.providerPaymentRef,
            },
          });
        } else if (input.status === WebhookStatus.COMPLETED) {
          await tx.entitlement.create({
            data: {
              userId: input.userId,
              publicationId: input.publicationId!,
              type: 'PURCHASE',
              sourceId: input.providerPaymentRef,
            },
          });
        }
        return purchase;
      });
    }

    if (!input.publicationId) {
      throw new BadRequestException('Publication id required for a publication payment');
    }
    if (input.status === WebhookStatus.REFUNDED) {
      throw new BadRequestException('Cannot refund an unknown payment');
    }
    const purchaseStatus = this.purchaseStatus(input.status);
    return this.prisma.$transaction(async (tx) => {
      const purchase = await tx.purchase.create({
        data: {
          userId: input.userId,
          publicationId: input.publicationId!,
          status: purchaseStatus,
          amountMinor: input.amountMinor,
          currency: input.currency,
          payment: {
            create: {
              provider: input.provider,
              providerPaymentRef: input.providerPaymentRef,
              status: input.status,
              amountMinor: input.amountMinor,
              currency: input.currency,
            },
          },
        },
      });
      if (purchaseStatus === PurchaseStatus.COMPLETED) {
        await tx.entitlement.create({
          data: {
            userId: input.userId,
            publicationId: input.publicationId!,
            type: 'PURCHASE',
            sourceId: input.providerPaymentRef,
          },
        });
      }
      return purchase;
    });
  }

  private purchaseStatus(status: WebhookStatus): PurchaseStatus {
    if (status === WebhookStatus.COMPLETED) return PurchaseStatus.COMPLETED;
    if (status === WebhookStatus.FAILED) return PurchaseStatus.FAILED;
    if (status === WebhookStatus.REFUNDED) return PurchaseStatus.REFUNDED;
    return PurchaseStatus.CANCELLED;
  }

  private canTransition(current: string, next: WebhookStatus): boolean {
    if (current === next) return true;
    if (current === WebhookStatus.COMPLETED) {
      return next === WebhookStatus.REFUNDED;
    }
    if (
      current === WebhookStatus.REFUNDED ||
      next === WebhookStatus.REFUNDED
    ) {
      return false;
    }
    return (
      current === WebhookStatus.FAILED ||
      current === WebhookStatus.CANCELLED
    );
  }
}
