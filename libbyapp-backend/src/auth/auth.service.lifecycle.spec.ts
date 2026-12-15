import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../database/prisma.service';
import { AuthService } from './auth.service';
import { EmailService } from './email.service';
import { createHash } from 'node:crypto';

function digest(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

describe('AuthService email lifecycle', () => {
  function createService(
    overrides: Record<string, unknown> = {},
  ) {
    const transaction = {
      emailVerificationToken: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockResolvedValue({ id: 'verification-id' }),
      },
      passwordResetToken: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockResolvedValue({ id: 'reset-id' }),
      },
      emailOutbox: {
        findFirst: jest.fn().mockResolvedValue(null),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue({
          email: 'reader@example.test',
          emailVerifiedAt: null,
          status: 'ACTIVE',
        }),
        update: jest.fn().mockResolvedValue({}),
      },
      authSession: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'user-id' }]),
    };
    const prisma = {
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      ),
      emailVerificationToken: { findUnique: jest.fn() },
      passwordResetToken: { findUnique: jest.fn() },
      user: { findUnique: jest.fn() },
      ...overrides,
    };
    const email = {
      isDeliveryEnabled: jest.fn().mockReturnValue(false),
      enqueue: jest.fn(),
    };
    const config = { get: jest.fn().mockReturnValue('production') };
    return {
      service: new AuthService(
        prisma as unknown as PrismaService,
        {} as JwtService,
        config as unknown as ConfigService,
        email as unknown as EmailService,
      ),
      prisma,
      transaction,
      email,
    };
  }

  it('consumes verification tokens atomically and invalidates sibling tokens', async () => {
    const token = 'verification-token-with-at-least-32-characters';
    const now = new Date();
    const { service, prisma, transaction } = createService();
    prisma.emailVerificationToken.findUnique = jest.fn().mockResolvedValue({
      id: 'verification-id',
      userId: 'user-id',
      usedAt: null,
      expiresAt: new Date(now.getTime() + 60_000),
    });

    await expect(service.verifyEmail({ token })).resolves.toEqual({
      success: true,
    });
    expect(prisma.emailVerificationToken.findUnique).toHaveBeenCalledWith({
      where: { tokenHash: digest(token) },
      select: { id: true, userId: true, usedAt: true, expiresAt: true },
    });
    expect(transaction.emailVerificationToken.updateMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'verification-id',
          usedAt: null,
          expiresAt: expect.objectContaining({ gt: expect.any(Date) }),
        }),
      }),
    );
    expect(transaction.emailVerificationToken.updateMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          userId: 'user-id',
          id: { not: 'verification-id' },
          usedAt: null,
        },
      }),
    );
  });

  it('invalidates reset siblings and revokes sessions while bumping token version', async () => {
    const token = 'password-reset-token-with-at-least-32-characters';
    const { service, prisma, transaction } = createService();
    prisma.passwordResetToken.findUnique = jest.fn().mockResolvedValue({
      id: 'reset-id',
      userId: 'user-id',
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(
      service.resetPassword({
        token,
        password: 'a-new-password-that-is-long-enough',
        confirmPassword: 'a-new-password-that-is-long-enough',
      }),
    ).resolves.toEqual({ success: true });
    expect(transaction.passwordResetToken.updateMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'reset-id',
          usedAt: null,
          expiresAt: expect.objectContaining({ gt: expect.any(Date) }),
        }),
      }),
    );
    expect(transaction.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-id' },
        data: expect.objectContaining({
          passwordHash: expect.any(String),
          tokenVersion: { increment: 1 },
        }),
      }),
    );
    expect(transaction.authSession.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-id', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  }, 30_000);

  it('rejects a token already consumed by a concurrent reset', async () => {
    const { service, prisma, transaction } = createService();
    prisma.passwordResetToken.findUnique = jest.fn().mockResolvedValue({
      id: 'reset-id',
      userId: 'user-id',
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    transaction.passwordResetToken.updateMany.mockResolvedValueOnce({ count: 0 });

    await expect(
      service.resetPassword({
        token: 'password-reset-token-with-at-least-32-characters',
        password: 'a-new-password-that-is-long-enough',
        confirmPassword: 'a-new-password-that-is-long-enough',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction.user.update).not.toHaveBeenCalled();
  }, 30_000);

  it('rejects expired verification and reset tokens before opening transactions', async () => {
    const { service, prisma } = createService();
    const expired = {
      id: 'expired-id',
      userId: 'user-id',
      usedAt: null,
      expiresAt: new Date(Date.now() - 1),
    };
    prisma.emailVerificationToken.findUnique = jest
      .fn()
      .mockResolvedValue(expired);
    prisma.passwordResetToken.findUnique = jest.fn().mockResolvedValue(expired);

    await expect(
      service.verifyEmail({ token: 'expired-verification-token-1234567890' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.resetPassword({
        token: 'expired-password-reset-token-1234567890',
        password: 'a-new-password-that-is-long-enough',
        confirmPassword: 'a-new-password-that-is-long-enough',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('returns the same password-reset response for existing and unknown emails', async () => {
    const knownAccount = createService({
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'user-id',
          email: 'reader@example.test',
          status: 'ACTIVE',
        }),
      },
    });
    const unknownAccount = createService({
      user: { findUnique: jest.fn().mockResolvedValue(null) },
    });

    await expect(
      knownAccount.service.forgotPassword({ email: 'reader@example.test' }),
    ).resolves.toEqual({
      success: true,
      message: 'If the account exists, password reset instructions will be sent.',
    });
    await expect(
      unknownAccount.service.forgotPassword({ email: 'missing@example.test' }),
    ).resolves.toEqual({
      success: true,
      message: 'If the account exists, password reset instructions will be sent.',
    });
  }, 30_000);
});
