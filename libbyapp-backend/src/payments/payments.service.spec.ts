import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import {
  PaymentWebhookDto,
  WebhookStatus,
} from './dto/payment-webhook.dto';
import { PaymentsService } from './payments.service';

const webhookSecret = 'test-webhook-secret-with-enough-entropy';
const unsignedInput = {
  provider: 'test-provider',
  providerPaymentRef: 'payment-123',
  status: WebhookStatus.COMPLETED,
  amountMinor: 499,
  currency: 'USD',
  userId: '00000000-0000-4000-8000-000000000001',
  publicationId: '00000000-0000-4000-8000-000000000002',
};

function sign(
  input: {
    provider: string;
    providerPaymentRef: string;
    status: WebhookStatus;
    amountMinor: number;
    currency: string;
    userId: string;
    publicationId?: string;
  },
  secret = webhookSecret,
): string {
  const payload = JSON.stringify([
    input.provider,
    input.providerPaymentRef,
    input.status,
    input.amountMinor,
    input.currency,
    input.userId,
    input.publicationId ?? null,
  ]);
  return createHmac('sha256', secret).update(payload).digest('hex');
}

function createService(secret: string | undefined) {
  const transactionClient = {
    purchase: {
      create: jest.fn().mockResolvedValue({ id: 'purchase-id' }),
      update: jest.fn().mockResolvedValue({ id: 'purchase-id' }),
    },
    paymentRecord: {
      findUnique: jest.fn().mockResolvedValue(null),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    entitlement: {
      create: jest.fn().mockResolvedValue({ id: 'entitlement-id' }),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const paymentRecordFindUnique = jest.fn().mockResolvedValue(null);
  const prisma = {
    paymentRecord: { findUnique: paymentRecordFindUnique },
    $transaction: jest.fn(
      (callback: (tx: typeof transactionClient) => Promise<unknown>) =>
        callback(transactionClient),
    ),
  };
  transactionClient.paymentRecord.findUnique = paymentRecordFindUnique;
  const config = { get: jest.fn().mockReturnValue(secret) };
  const service = new PaymentsService(
    prisma as unknown as PrismaService,
    config as unknown as ConfigService,
  );
  return { service, prisma, transactionClient };
}

function existingPayment(status: WebhookStatus) {
  return {
    id: 'payment-record-id',
    purchaseId: 'purchase-id',
    provider: unsignedInput.provider,
    providerPaymentRef: unsignedInput.providerPaymentRef,
    status,
    amountMinor: unsignedInput.amountMinor,
    currency: unsignedInput.currency,
    purchase: {
      id: 'purchase-id',
      userId: unsignedInput.userId,
      publicationId: unsignedInput.publicationId,
      status,
    },
  };
}

describe('PaymentsService', () => {
  it('fails closed when the webhook secret is not configured', async () => {
    const { service, prisma } = createService(undefined);

    await expect(
      service.webhook({ ...unsignedInput, signature: sign(unsignedInput) }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(prisma.paymentRecord.findUnique).not.toHaveBeenCalled();
  });

  it('rejects invalid signatures before writing payment or entitlement data', async () => {
    const { service, prisma } = createService(webhookSecret);

    await expect(
      service.webhook({ ...unsignedInput, signature: '0'.repeat(64) }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.paymentRecord.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a missing signature before writing payment or entitlement data', async () => {
    const { service, prisma } = createService(webhookSecret);

    await expect(
      service.webhook({ ...unsignedInput, signature: '' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.paymentRecord.findUnique).not.toHaveBeenCalled();
  });

  it('accepts a valid signature and creates the purchase entitlement', async () => {
    const { service, prisma, transactionClient } = createService(webhookSecret);
    const input: PaymentWebhookDto = {
      ...unsignedInput,
      signature: sign(unsignedInput),
    };

    await expect(service.webhook(input)).resolves.toEqual({ id: 'purchase-id' });
    expect(prisma.paymentRecord.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { providerPaymentRef: input.providerPaymentRef },
      }),
    );
    expect(transactionClient.entitlement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: input.userId,
        publicationId: input.publicationId,
        sourceId: input.providerPaymentRef,
      }),
    });
  });

  it('updates completed purchases and removes their entitlement on refund', async () => {
    const { service, prisma, transactionClient } = createService(webhookSecret);
    prisma.paymentRecord.findUnique.mockResolvedValue(
      existingPayment(WebhookStatus.COMPLETED),
    );
    const input = {
      ...unsignedInput,
      status: WebhookStatus.REFUNDED,
    };

    await service.webhook({ ...input, signature: sign(input) });

    expect(transactionClient.purchase.update).toHaveBeenCalledWith({
      where: { id: 'purchase-id' },
      data: { status: 'REFUNDED' },
    });
    expect(transactionClient.paymentRecord.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'payment-record-id',
        status: WebhookStatus.COMPLETED,
      },
      data: { status: WebhookStatus.REFUNDED },
    });
    expect(transactionClient.entitlement.deleteMany).toHaveBeenCalledWith({
      where: {
        userId: unsignedInput.userId,
        publicationId: unsignedInput.publicationId,
        type: 'PURCHASE',
        sourceId: unsignedInput.providerPaymentRef,
      },
    });
  });

  it('rejects a completion callback after a refund without restoring access', async () => {
    const { service, prisma } = createService(webhookSecret);
    prisma.paymentRecord.findUnique.mockResolvedValue(
      existingPayment(WebhookStatus.REFUNDED),
    );
    const input = {
      ...unsignedInput,
      status: WebhookStatus.COMPLETED,
    };

    await expect(
      service.webhook({ ...input, signature: sign(input) }),
    ).rejects.toThrow('Invalid payment status transition');
    expect(prisma.$transaction).toHaveBeenCalled();
  });

  it('rejects a refund callback that does not match the recorded payment', async () => {
    const { service, prisma, transactionClient } = createService(webhookSecret);
    prisma.paymentRecord.findUnique.mockResolvedValue(
      existingPayment(WebhookStatus.COMPLETED),
    );
    const input = {
      ...unsignedInput,
      status: WebhookStatus.REFUNDED,
      amountMinor: 500,
    };

    await expect(
      service.webhook({ ...input, signature: sign(input) }),
    ).rejects.toThrow('Payment callback does not match the recorded payment');
    expect(prisma.$transaction).toHaveBeenCalled();
    expect(transactionClient.paymentRecord.updateMany).not.toHaveBeenCalled();
  });

  it('rejects a refund callback for an unknown payment reference', async () => {
    const { service, prisma } = createService(webhookSecret);
    const input = {
      ...unsignedInput,
      status: WebhookStatus.REFUNDED,
    };

    await expect(
      service.webhook({ ...input, signature: sign(input) }),
    ).rejects.toThrow('Cannot refund an unknown payment');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('accepts an idempotent duplicate callback without writing again', async () => {
    const { service, prisma, transactionClient } = createService(webhookSecret);
    const existing = existingPayment(WebhookStatus.COMPLETED);
    prisma.paymentRecord.findUnique.mockResolvedValue(existing);
    const input = { ...unsignedInput };

    await expect(
      service.webhook({ ...input, signature: sign(input) }),
    ).resolves.toEqual(existing.purchase);
    expect(prisma.$transaction).toHaveBeenCalled();
    expect(transactionClient.paymentRecord.updateMany).not.toHaveBeenCalled();
  });

  it('does not overwrite a payment status changed concurrently', async () => {
    const { service, prisma, transactionClient } = createService(webhookSecret);
    const failed = existingPayment(WebhookStatus.FAILED);
    const cancelled = existingPayment(WebhookStatus.CANCELLED);
    prisma.paymentRecord.findUnique
      .mockResolvedValueOnce(failed)
      .mockResolvedValueOnce(failed)
      .mockResolvedValueOnce(cancelled);
    transactionClient.paymentRecord.updateMany.mockResolvedValue({ count: 0 });
    const input = {
      ...unsignedInput,
      status: WebhookStatus.COMPLETED,
    };

    await expect(
      service.webhook({ ...input, signature: sign(input) }),
    ).rejects.toThrow('Invalid payment status transition');
    expect(transactionClient.purchase.update).not.toHaveBeenCalled();
    expect(transactionClient.entitlement.create).not.toHaveBeenCalled();
  });
});
