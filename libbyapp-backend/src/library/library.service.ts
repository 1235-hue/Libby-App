import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class LibraryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: PaginationDto) {
    const filtered = query.search
      ? this.prisma.libraryEntry
          .where({ userId })
          .where((entry) =>
            entry.publication.some((publication) =>
              publication.title.ilike(`%${query.search}%`),
            ),
          )
      : this.prisma.libraryEntry.where({ userId });
    const [data, total] = await Promise.all([
      filtered
        .offset((query.page - 1) * query.limit)
        .limit(query.limit)
        .orderBy((entry) => entry.addedAt.desc())
        .include('publication', (publication) =>
          publication
            .include('authors', (authors) =>
              authors
                .orderBy((author) => author.position.asc())
                .include('author', (author) => author.select('name', 'slug')),
            )
            .include('media', (media) => media.where({ role: 'COVER' })),
        )
        .all(),
      filtered.aggregate((aggregate) => ({ total: aggregate.count() })),
    ]);
    return paginated(data, total.total, query.page, query.limit);
  }

  async add(userId: string, publicationId: string) {
    const publication = await this.prisma.publication
      .where({ id: publicationId, status: 'PUBLISHED' })
      .select('id')
      .first();
    if (!publication) throw new NotFoundException('Published work not found');
    const existing = await this.prisma.libraryEntry
      .where({ userId, publicationId })
      .first();
    if (existing) return existing;
    return this.prisma.libraryEntry.create({ userId, publicationId });
  }

  async remove(userId: string, publicationId: string): Promise<{ success: true }> {
    await this.prisma.libraryEntry
      .where({ userId, publicationId })
      .deleteAll();
    return { success: true };
  }
}
