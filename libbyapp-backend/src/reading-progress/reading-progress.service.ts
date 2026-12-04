import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PublicationStatus, Prisma } from '../database/prisma-client';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';
import { UpdateReadingProgressDto } from './dto/update-reading-progress.dto';

@Injectable()
export class ReadingProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: PaginationDto) {
    const where: Prisma.ReadingProgressWhereInput = {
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
      this.prisma.readingProgress.findMany({
        where,
        ...pagination(query.page, query.limit),
        orderBy: { lastReadAt: 'desc' },
        include: {
          publication: { select: { id: true, slug: true, title: true } },
          currentChapter: { select: { id: true, title: true, position: true } },
        },
      }),
      this.prisma.readingProgress.count({ where }),
    ]);
    return paginated(data, total, query.page, query.limit);
  }

  async update(
    userId: string,
    publicationId: string,
    input: UpdateReadingProgressDto,
  ) {
    const publication = await this.prisma.publication.findFirst({
      where: { id: publicationId, status: PublicationStatus.PUBLISHED },
      select: { id: true, pageCount: true },
    });
    if (!publication) throw new NotFoundException('Published work not found');
    if (
      input.currentPage !== undefined &&
      publication.pageCount !== null &&
      input.currentPage > publication.pageCount
    ) {
      throw new UnprocessableEntityException(
        'Current page cannot exceed the publication page count',
      );
    }
    if (input.currentChapterId) {
      const chapter = await this.prisma.publicationChapter.findFirst({
        where: { id: input.currentChapterId, publicationId },
        select: { id: true },
      });
      if (!chapter) {
        throw new NotFoundException('Chapter does not belong to this publication');
      }
    }
    const now = new Date();
    return this.prisma.readingProgress.upsert({
      where: { userId_publicationId: { userId, publicationId } },
      create: {
        userId,
        publicationId,
        ...input,
        lastReadAt: now,
      },
      update: { ...input, lastReadAt: now },
      include: {
        publication: { select: { id: true, slug: true, title: true } },
        currentChapter: { select: { id: true, title: true, position: true } },
      },
    });
  }
}
