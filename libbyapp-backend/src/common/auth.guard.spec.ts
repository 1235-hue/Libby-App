import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../database/prisma.service';
import { AuthGuard } from './auth.guard';

describe('AuthGuard email and token-version checks', () => {
  function createGuard(
    payload: { sub: string; username: string; tokenVersion: number },
    user: { status: string; emailVerifiedAt: Date | null; tokenVersion: number } | null,
  ) {
    const jwt = { verifyAsync: jest.fn().mockResolvedValue(payload) };
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(user) },
    };
    const request = { headers: { authorization: 'Bearer access-token' } };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    };
    return {
      guard: new AuthGuard(
        jwt as unknown as JwtService,
        prisma as unknown as PrismaService,
      ),
      context: context as unknown as ExecutionContext,
      prisma,
      request,
    };
  }

  it('accepts a verified user with the current token version', async () => {
    const payload = {
      sub: 'user-id',
      username: 'reader',
      tokenVersion: 2,
    };
    const { guard, context, request } = createGuard(payload, {
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      tokenVersion: 2,
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request).toHaveProperty('user', payload);
  });

  it('rejects unverified users and access tokens invalidated by a password reset', async () => {
    const payload = {
      sub: 'user-id',
      username: 'reader',
      tokenVersion: 2,
    };
    const unverified = createGuard(payload, {
      status: 'ACTIVE',
      emailVerifiedAt: null,
      tokenVersion: 2,
    });
    const invalidated = createGuard(payload, {
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      tokenVersion: 3,
    });

    await expect(unverified.guard.canActivate(unverified.context)).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(invalidated.guard.canActivate(invalidated.context)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
