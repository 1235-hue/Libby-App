import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AuthorsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto) {
    let collection = this.prisma.orm.public.Author;
    if (query.search) {
      const term = `%${query.search}%`;
      collection = collection.where((a) => a.name.ilike(term));
    }
    const [rows, total] = await Promise.all([
      collection
        .orderBy((a) => a.name.asc())
        .offset(pagination(query.page, query.limit).skip)
        .limit(pagination(query.page, query.limit).take)
        .include('followers', (f) => f.count())
        .include('publications', (p) => p.count())
        .all(),
      collection.aggregate((a) => ({ total: a.count() })),
    ]);
    const data = rows.map(({ followers, publications, ...author }) => ({
      ...author,
      _count: { followers, publications },
    }));
    return paginated(data, total.total, query.page, query.limit);
  }

  async findBySlug(slug: string) {
    const author = await this.prisma.orm.public.Author
      .include('publications', (p) =>
        p
          .where({ status: 'PUBLISHED' })
          .include('publication', (pub) =>
            pub.include('media', (m) => m.where({ role: 'COVER' })),
          )
          .orderBy((pa) => pa.position.asc()),
      )
      .include('followers', (f) => f.count())
      .first({ slug });
    if (!author) throw new NotFoundException('Author not found');
    const { followers, ...rest } = author;
    return { ...rest, _count: { followers } };
  }
}
