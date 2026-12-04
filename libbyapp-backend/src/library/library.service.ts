import { Injectable, NotFoundException } from '@nestjs/common';
import { PublicationStatus, Prisma } from '../database/prisma-client';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class LibraryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: PaginationDto) {
    const where: Prisma.LibraryEntryWhereInput = {
      userId,
      ...(query.search
        ? {
            publication: {
              title: { contains: query.search, mode: 'insensitive' },
            },
          }
        : {}),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.libraryEntry.findMany({
        where,
        ...pagination(query.page, query.limit),
        orderBy: { addedAt: 'desc' },
        include: {
          publication: {
            include: {
              authors: {
                include: { author: { select: { name: true, slug: true } } },
                orderBy: { position: 'asc' },
              },
              media: { where: { role: 'COVER' } },
            },
          },
        },
      }),
      this.prisma.libraryEntry.count({ where }),
    ]);
    return paginated(data, total, query.page, query.limit);
  }

  async add(userId: string, publicationId: string) {
    const publication = await this.prisma.publication.findFirst({
      where: { id: publicationId, status: PublicationStatus.PUBLISHED },
      select: { id: true },
    });
    if (!publication) throw new NotFoundException('Published work not found');
    return this.prisma.libraryEntry.upsert({
      where: { userId_publicationId: { userId, publicationId } },
      create: { userId, publicationId },
      update: {},
    });
  }

  async remove(userId: string, publicationId: string): Promise<{ success: true }> {
    await this.prisma.libraryEntry.deleteMany({ where: { userId, publicationId } });
    return { success: true };
  }
}
