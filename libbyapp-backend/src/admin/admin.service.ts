import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PublicationStatus, UserRole, UserStatus } from '@prisma/client';
import {
  PaginationDto,
  paginated,
  pagination,
} from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async listUsers(query: PaginationDto) {
    const where = query.search
      ? {
          OR: [
            { username: { contains: query.search, mode: 'insensitive' as const } },
            { email: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        ...pagination(query.page, query.limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          profile: { select: { displayName: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return paginated(data, total, query.page, query.limit);
  }

  promoteAuthor(userId: string, actorId: string) {
    return this.changeAuthorRole(userId, actorId, UserRole.READER, UserRole.AUTHOR);
  }

  revokeAuthor(userId: string, actorId: string) {
    return this.changeAuthorRole(userId, actorId, UserRole.AUTHOR, UserRole.READER);
  }

  private changeAuthorRole(
    userId: string,
    actorId: string,
    expectedRole: UserRole,
    nextRole: UserRole,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const target = await transaction.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
      });
      if (!target) throw new NotFoundException('User not found');
      if (target.role !== expectedRole) {
        throw new ConflictException(
          `Only ${expectedRole.toLowerCase()} users can be changed to ${nextRole.toLowerCase()}`,
        );
      }

      const changed = await transaction.user.updateMany({
        where: { id: userId, role: expectedRole },
        data: { role: nextRole },
      });
      if (changed.count !== 1) {
        throw new ConflictException('User role changed before this request completed');
      }
      const user = await transaction.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          profile: { select: { displayName: true } },
        },
      });
      await transaction.auditEvent.create({
        data: {
          actorId,
          action: nextRole === UserRole.AUTHOR ? 'USER_ROLE_PROMOTED' : 'USER_ROLE_REVOKED',
          entityType: 'USER',
          entityId: userId,
          metadata: { previousRole: expectedRole, newRole: nextRole },
        },
      });
      return user;
    });
  }

  async analytics() {
    const [users, publications, purchases, reports] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.publication.count(),
      this.prisma.purchase.count(),
      this.prisma.moderationReport.count({ where: { status: 'OPEN' } }),
    ]);
    return { users, publications, purchases, openReports: reports };
  }

  async suspendUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new NotFoundException('User not found');
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { status: UserStatus.SUSPENDED },
      }),
      this.prisma.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { success: true };
  }

  async removePublication(publicationId: string) {
    const publication = await this.prisma.publication.findUnique({
      where: { id: publicationId },
      select: { id: true },
    });
    if (!publication) throw new NotFoundException('Publication not found');
    await this.prisma.publication.update({
      where: { id: publicationId },
      data: { status: PublicationStatus.REMOVED },
    });
    return { success: true };
  }

  listReports() {
    return this.prisma.moderationReport.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        reporter: { select: { id: true, username: true } },
        publication: { select: { id: true, slug: true, title: true } },
      },
    });
  }
}
