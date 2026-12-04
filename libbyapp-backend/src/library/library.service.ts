import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class LibraryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: PaginationDto) {
    let collection = this.prisma.orm.public.LibraryEntry.where({ userId });
    if (query.search) {
      const term = `%${query.search}%`;
      collection = collection.where((e) => e.publication.title.ilike(term));
    }
    const [data, total] = await Promise.all([
      collection
        .orderBy((e) => e.addedAt.desc())
        .offset(pagination(query.page, query.limit).skip)
        .limit(pagination(query.page, query.limit).take)
        .include('publication', (p) =>
          p
            .include('authors', (a) =>
              a
                .orderBy((pa) => pa.position.asc())
                .include('author', (au) => au.select('name', 'slug')),
            )
            .include('media', (m) => m.where({ role: 'COVER' })),
        )
        .all(),
      collection.aggregate((a) => ({ total: a.count() })),
    ]);
    return paginated(data, total.total, query.page, query.limit);
  }

  async add(userId: string, publicationId: string) {
    const publication = await this.prisma.orm.public.Publication.where({
      id: publicationId,
      status: 'PUBLISHED',
    })
      .select('id')
      .first();
    if (!publication) throw new NotFoundException('Published work not found');
    return this.prisma.orm.public.LibraryEntry.where({ userId, publicationId }).upsert({
      create: { userId, publicationId },
      update: {},
    });
  }

  async remove(
    userId: string,
    publicationId: string,
  ): Promise<{ success: true }> {
    await this.prisma.orm.public.LibraryEntry
      .where({ userId, publicationId })
      .deleteAll();
    return { success: true };
  }
}
