import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PublicationAccess, PublicationStatus, Prisma } from '@prisma/client';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';
import { PublicationsService } from '../publications/publications.service';
import { UpdateReadingProgressDto } from './dto/update-reading-progress.dto';

@Injectable()
export class ReadingProgressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly publications: PublicationsService,
  ) {}

  async list(userId: string, query: PaginationDto) {
    const filtered = query.search
      ? this.prisma.readingProgress
          .where({ userId })
          .where((progress) =>
            progress.publication.some((publication) =>
              publication.title.ilike(`%${query.search}%`),
            ),
          )
      : this.prisma.readingProgress.where({ userId });
    const [data, total] = await Promise.all([
      filtered
        .offset((query.page - 1) * query.limit)
        .limit(query.limit)
        .orderBy((progress) => progress.lastReadAt.desc())
        .include('publication', (publication) =>
          publication.select('id', 'slug', 'title'),
        )
        .include('currentChapter', (chapter) =>
          chapter.select('id', 'title', 'position'),
        )
        .all(),
      filtered.aggregate((aggregate) => ({ total: aggregate.count() })),
    ]);
    const rows = data.map(({ percentComplete, ...progress }) => ({
      ...progress,
      percentComplete: Number(percentComplete),
    }));
    return paginated(rows, total.total, query.page, query.limit);
  }

  async update(
    userId: string,
    publicationId: string,
    input: UpdateReadingProgressDto,
  ) {
    const publication = await this.prisma.publication
      .where({ id: publicationId, status: 'PUBLISHED' })
      .select('id', 'pageCount', 'access')
      .first();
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
      await this.publications.findChapter(
        publicationId,
        input.currentChapterId,
        userId,
      );
    } else if (publication.access !== PublicationAccess.FREE) {
      throw new BadRequestException(
        'A chapter is required to verify access for this publication',
      );
    }
    const now = new Date();
    const percentComplete = String(input.percentComplete);
    const existing = await this.prisma.readingProgress
      .where({ userId, publicationId })
      .first();
    if (existing) {
      await this.prisma.readingProgress
        .where({ userId, publicationId })
        .update({
          currentChapterId: input.currentChapterId,
          currentPage: input.currentPage,
          percentComplete,
          lastReadAt: now,
        });
    } else {
      await this.prisma.readingProgress.create({
        userId,
        publicationId,
        currentChapterId: input.currentChapterId,
        currentPage: input.currentPage,
        percentComplete,
        lastReadAt: now,
      });
    }
    return this.prisma.readingProgress
      .where({ userId, publicationId })
      .include('publication', (publication) =>
        publication.select('id', 'slug', 'title'),
      )
      .include('currentChapter', (chapter) =>
        chapter.select('id', 'title', 'position'),
      )
      .first();
  }
}
