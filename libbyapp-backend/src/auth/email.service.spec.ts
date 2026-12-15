import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { EmailService } from './email.service';
import type { Prisma } from '@prisma/client';

describe('EmailService', () => {
  it('encrypts tokens before persisting queued email', async () => {
    const token = 'sensitive-verification-token';
    const transaction = {
      emailOutbox: { create: jest.fn().mockResolvedValue({ id: 'outbox-id' }) },
    };
    const config = {
      getOrThrow: jest.fn().mockReturnValue('a'.repeat(64)),
      get: jest.fn().mockReturnValue(''),
    };
    const service = new EmailService(
      config as unknown as ConfigService,
      {} as PrismaService,
    );

    await expect(
      service.enqueue(
        transaction as unknown as Prisma.TransactionClient,
        {
          userId: '00000000-0000-4000-8000-000000000001',
          recipient: 'reader@example.test',
          template: 'VERIFY_EMAIL',
          token,
        },
      ),
    ).resolves.toEqual({ id: 'outbox-id' });

    const data = transaction.emailOutbox.create.mock.calls[0][0].data;
    expect(data.tokenCiphertext).not.toContain(token);
    expect(data.tokenCiphertext.split('.')).toHaveLength(3);
    expect(data.template).toBe('VERIFY_EMAIL');
  });

  it('delivers queued tokens through Resend without exposing provider credentials', async () => {
    const token = 'private-reset-token';
    const key = 'b'.repeat(64);
    const queueData: { tokenCiphertext: string; template: string } = {
      tokenCiphertext: '',
      template: '',
    };
    const transaction = {
      emailOutbox: {
        create: jest.fn().mockImplementation(({ data }) => {
          queueData.tokenCiphertext = data.tokenCiphertext;
          queueData.template = data.template;
          return { id: 'outbox-id' };
        }),
      },
    };
    const message = {
      id: 'outbox-id',
      recipient: 'reader@example.test',
      template: 'RESET_PASSWORD',
      tokenCiphertext: '',
      attempts: 0,
      lockedAt: null,
      createdAt: new Date(),
    };
    const prisma = {
      emailOutbox: {
        findFirst: jest.fn().mockResolvedValueOnce(message).mockResolvedValue(null),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        update: jest.fn().mockResolvedValue({}),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      emailVerificationToken: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
      passwordResetToken: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
    };
    const values: Record<string, string> = {
      EMAIL_PROVIDER: 'resend',
      EMAIL_ENCRYPTION_KEY: key,
      EMAIL_API_KEY: 'test-provider-secret',
      EMAIL_FROM: 'notifications@example.test',
      FRONTEND_URL: 'https://reader.example.test',
    };
    const config = {
      get: (name: string) => values[name],
      getOrThrow: (name: string) => values[name],
    };
    const service = new EmailService(
      config as unknown as ConfigService,
      prisma as unknown as PrismaService,
    );
    await service.enqueue(
      transaction as unknown as Prisma.TransactionClient,
      {
        userId: '00000000-0000-4000-8000-000000000001',
        recipient: message.recipient,
        template: 'RESET_PASSWORD',
        token,
      },
    );
    message.tokenCiphertext = queueData.tokenCiphertext;
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      body: { cancel: jest.fn() },
    } as unknown as Response);

    let fetchCalls: typeof fetch.mock.calls = [];
    try {
      await service.processPending();
      fetchCalls = fetch.mock.calls.slice();
    } finally {
      fetch.mockRestore();
    }

    expect(prisma.emailOutbox.findFirst).toHaveBeenCalled();
    expect(prisma.emailOutbox.updateMany).toHaveBeenCalled();
    expect(prisma.emailOutbox.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'outbox-id' },
        data: expect.objectContaining({
          sentAt: expect.any(Date),
          tokenCiphertext: '',
          lockedAt: null,
        }),
      }),
    );
    expect(fetchCalls).toHaveLength(1);
    expect(fetchCalls[0]).toEqual([
      'https://api.resend.com/emails',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-provider-secret',
          'Idempotency-Key': 'libbyapp-auth-outbox-id',
        }),
        signal: expect.any(AbortSignal),
      }),
    ]);
    const requestBody = JSON.parse(fetchCalls[0][1]?.body as string) as {
      text: string;
      html: string;
    };
    expect(requestBody.text).toContain(token);
    expect(requestBody.html).toContain(token);
  });
});
