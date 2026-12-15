import { ConflictException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { AdminService } from './admin.service';

describe('AdminService role management', () => {
  function createService(targetRole: UserRole | null) {
    const target = targetRole ? { id: 'target-id', role: targetRole } : null;
    const updatedUser = {
      id: 'target-id',
      username: 'reader',
      email: 'reader@example.test',
      role: UserRole.AUTHOR,
      status: 'ACTIVE',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      profile: { displayName: 'Reader' },
    };
    const transaction = {
      user: {
        findUnique: jest.fn().mockResolvedValue(target),
        findUniqueOrThrow: jest.fn().mockResolvedValue(updatedUser),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      auditEvent: { create: jest.fn().mockResolvedValue({}) },
    };
    const prisma = {
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      ),
    };
    return {
      service: new AdminService(prisma as unknown as PrismaService),
      transaction,
      prisma,
      updatedUser,
    };
  }

  it('promotes only readers and records the actor and role transition', async () => {
    const { service, transaction, updatedUser } = createService(UserRole.READER);

    await expect(service.promoteAuthor('target-id', 'admin-id')).resolves.toEqual(
      updatedUser,
    );
    expect(transaction.user.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'target-id', role: UserRole.READER },
        data: { role: UserRole.AUTHOR },
      }),
    );
    expect(transaction.auditEvent.create).toHaveBeenCalledWith({
      data: {
        actorId: 'admin-id',
        action: 'USER_ROLE_PROMOTED',
        entityType: 'USER',
        entityId: 'target-id',
        metadata: { previousRole: UserRole.READER, newRole: UserRole.AUTHOR },
      },
    });
  });

  it('revokes author to reader and audits the transition', async () => {
    const { service, transaction } = createService(UserRole.AUTHOR);

    await service.revokeAuthor('target-id', 'admin-id');

    expect(transaction.user.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'target-id', role: UserRole.AUTHOR },
        data: { role: UserRole.READER },
      }),
    );
    expect(transaction.auditEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'USER_ROLE_REVOKED',
          metadata: { previousRole: UserRole.AUTHOR, newRole: UserRole.READER },
        }),
      }),
    );
  });

  it('rejects role changes for a missing user without writing an audit event', async () => {
    const { service, transaction } = createService(null);

    await expect(service.promoteAuthor('missing-id', 'admin-id')).rejects.toThrow(
      NotFoundException,
    );
    expect(transaction.user.updateMany).not.toHaveBeenCalled();
    expect(transaction.auditEvent.create).not.toHaveBeenCalled();
  });

  it('rejects invalid role transitions without changing or auditing the user', async () => {
    const { service, transaction } = createService(UserRole.ADMIN);

    await expect(service.revokeAuthor('target-id', 'admin-id')).rejects.toThrow(
      ConflictException,
    );
    expect(transaction.user.updateMany).not.toHaveBeenCalled();
    expect(transaction.auditEvent.create).not.toHaveBeenCalled();
  });
});
