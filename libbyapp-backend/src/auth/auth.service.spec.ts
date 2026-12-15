import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service';
import { AuthService } from './auth.service';
import { EmailService } from './email.service';
import { RegisterDto } from './dto/register.dto';

describe('AuthService', () => {
  it('stores a password hash and queues verification without creating a session', async () => {
    const user = {
      id: '00000000-0000-4000-8000-000000000001',
      username: 'reader_one',
      email: 'reader@example.test',
      profile: { displayName: 'Reader One' },
      role: 'READER',
    };
    const transaction = {
      user: {
        create: jest.fn().mockResolvedValue(user),
      },
      emailVerificationToken: {
        create: jest.fn().mockResolvedValue({ id: 'verification-id' }),
      },
      emailOutbox: { create: jest.fn().mockResolvedValue({ id: 'email-id' }) },
    };
    const prisma = {
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      ),
      authSession: { create: jest.fn() },
    };
    const jwt = { signAsync: jest.fn() };
    const config = {
      getOrThrow: jest.fn().mockReturnValue(30),
      get: jest.fn().mockReturnValue('development'),
    };
    const email = {
      isDeliveryEnabled: jest.fn().mockReturnValue(false),
      enqueue: jest.fn(),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
        { provide: ConfigService, useValue: config },
        { provide: EmailService, useValue: email },
      ],
    }).compile();
    const service = moduleRef.get(AuthService);
    const input: RegisterDto = {
      email: 'reader@example.test',
      username: 'reader_one',
      displayName: 'Reader One',
      password: 'a-unique-local-password',
      confirmPassword: 'a-unique-local-password',
    };

    const result = await service.register(input);
    const createUser = transaction.user.create.mock.calls[0][0];
    expect(await argon2.verify(createUser.data.passwordHash, input.password)).toBe(true);
    expect(result).toMatchObject({
      user: { username: 'reader_one', email: 'reader@example.test' },
      verificationRequired: true,
    });
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(result).toHaveProperty('developmentEmailVerificationToken');
    expect(transaction.emailVerificationToken.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: user.id,
          tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/),
          expiresAt: expect.any(Date),
        }),
      }),
    );
    expect(prisma.authSession.create).not.toHaveBeenCalled();
    await moduleRef.close();
  }, 30_000);

  it('rotates opaque refresh secrets and stores only their hash', async () => {
    const sessionId = '00000000-0000-4000-8000-000000000003';
    const secret = 'existing-refresh-secret-value';
    const refreshTokenHash = await argon2.hash(secret);
    const prisma = {
      authSession: {
        findUnique: jest.fn().mockResolvedValue({
          id: sessionId,
          refreshTokenHash,
          expiresAt: new Date(Date.now() + 60_000),
          revokedAt: null,
          user: {
            id: '00000000-0000-4000-8000-000000000004',
            username: 'reader_one',
            status: UserStatus.ACTIVE,
            emailVerifiedAt: new Date(),
            tokenVersion: 3,
          },
        }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };
    const jwt = { signAsync: jest.fn().mockResolvedValue('new-access-token') };
    const config = { getOrThrow: jest.fn().mockReturnValue(30) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
        { provide: ConfigService, useValue: config },
        {
          provide: EmailService,
          useValue: { isDeliveryEnabled: jest.fn().mockReturnValue(false), enqueue: jest.fn() },
        },
      ],
    }).compile();
    const service = moduleRef.get(AuthService);

    const result = await service.refresh(`${sessionId}.${secret}`);
    const rotatedHash = prisma.authSession.updateMany.mock.calls[0][0].data
      .refreshTokenHash;

    expect(result.accessToken).toBe('new-access-token');
    expect(result.refreshToken).toMatch(new RegExp(`^${sessionId}\\.`));
    expect(await argon2.verify(rotatedHash, result.refreshToken.split('.')[1])).toBe(
      true,
    );
    expect(prisma.authSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: sessionId, refreshTokenHash },
      }),
    );
    await moduleRef.close();
  }, 30_000);
});
