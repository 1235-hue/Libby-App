import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AuthorsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto) {
    const filtered = query.search
      ? this.prisma.author.where((author) =>
          author.name.ilike(`%${query.search}%`),
        )
      : this.prisma.author;
    const [data, total] = await Promise.all([
      filtered
        .offset((query.page - 1) * query.limit)
        .limit(query.limit)
        .orderBy((author) => author.name.asc())
        .include('followers', (followers) => followers.count())
        .include('publications', (publications) => publications.count())
        .all(),
      filtered.aggregate((aggregate) => ({ total: aggregate.count() })),
    ]);
    const rows = data.map(({ followers, publications, ...author }) => ({
      ...author,
      _count: { followers, publications },
    }));
    return paginated(rows, total.total, query.page, query.limit);
  }

  async findBySlug(slug: string) {
    const author = await this.prisma.author
      .where({ slug })
      .include('publications', (publicationAuthor) =>
        publicationAuthor
          .where((pa) => pa.publication.some((p) => p.status.eq('PUBLISHED')))
          .orderBy((pa) => pa.position.asc())
          .include('publication', (publication) =>
            publication.include('media', (media) =>
              media
                .where({ role: 'COVER' })
                .orderBy((m) => m.createdAt.desc()),
            ),
          ),
      )
      .first();
    if (!author) throw new NotFoundException('Author not found');
    const [followers, publications] = await Promise.all([
      this.prisma.authorFollow
        .where({ authorId: author.id })
        .aggregate((aggregate) => ({ total: aggregate.count() })),
      this.prisma.publicationAuthor
        .where({ authorId: author.id })
        .aggregate((aggregate) => ({ total: aggregate.count() })),
    ]);
    return {
      ...author,
      _count: { followers: followers.total, publications: publications.total },
    };
  }
}
