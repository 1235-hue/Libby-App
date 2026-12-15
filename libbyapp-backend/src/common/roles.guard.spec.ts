import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../database/prisma.service';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  function createGuard(user: { role: string; status: string } | null) {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['AUTHOR']),
    };
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(user) },
    };
    const request = {
      user: { sub: 'user-id', username: 'reader', role: 'AUTHOR' },
    };
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => request }),
    };
    return {
      guard: new RolesGuard(
        reflector as unknown as Reflector,
        prisma as unknown as PrismaService,
      ),
      context: context as unknown as ExecutionContext,
      prisma,
    };
  }

  it('allows access based on the current active database role', async () => {
    const { guard, context, prisma } = createGuard({
      role: 'AUTHOR',
      status: 'ACTIVE',
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-id' },
      select: { role: true, status: true },
    });
  });

  it('denies access after author eligibility is revoked, even with a stale token role', async () => {
    const { guard, context } = createGuard({
      role: 'READER',
      status: 'ACTIVE',
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('denies suspended users even when they retain an eligible role', async () => {
    const { guard, context } = createGuard({
      role: 'AUTHOR',
      status: 'SUSPENDED',
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
