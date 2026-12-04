import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';
import { UpdateReadingProgressDto } from './dto/update-reading-progress.dto';

@Injectable()
export class ReadingProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: PaginationDto) {
    let collection = this.prisma.orm.public.ReadingProgress.where({ userId });
    if (query.search) {
      const term = `%${query.search}%`;
      collection = collection.where((p) => p.publication.title.ilike(term));
    }
    const [rows, total] = await Promise.all([
      collection
        .orderBy((p) => p.lastReadAt.desc())
        .offset(pagination(query.page, query.limit).skip)
        .limit(pagination(query.page, query.limit).take)
        .include('publication', (p) => p.select('id', 'slug', 'title'))
        .include('currentChapter', (c) => c.select('id', 'title', 'position'))
        .all(),
      collection.aggregate((a) => ({ total: a.count() })),
    ]);
    return paginated(rows, total.total, query.page, query.limit);
  }

  async update(
    userId: string,
    publicationId: string,
    input: UpdateReadingProgressDto,
  ) {
    const publication = await this.prisma.orm.public.Publication
      .where({ id: publicationId, status: 'PUBLISHED' })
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
      const chapter = await this.prisma.orm.public.PublicationChapter
        .where({ id: input.currentChapterId, publicationId })
        .first();
      if (!chapter) {
        throw new NotFoundException(
          'Chapter does not belong to this publication',
        );
      }
    }
    const now = new Date();
    return this.prisma.orm.public.ReadingProgress
      .where({ userId, publicationId })
      .upsert({
        create: {
          userId,
          publicationId,
          ...input,
          lastReadAt: now,
        },
        update: { ...input, lastReadAt: now },
      });
  }
}
