import { Injectable } from '@nestjs/common';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto) {
    let collection = this.prisma.orm.public.Category;
    if (query.search) {
      const term = `%${query.search}%`;
      collection = collection.where((c) => c.name.ilike(term));
    }
    const [rows, total] = await Promise.all([
      collection
        .orderBy((c) => c.name.asc())
        .offset(pagination(query.page, query.limit).skip)
        .limit(pagination(query.page, query.limit).take)
        .include('parent')
        .include('publications', (p) => p.count())
        .all(),
      collection.aggregate((a) => ({ total: a.count() })),
    ]);
    const data = rows.map(({ publications, ...category }) => ({
      ...category,
      _count: { publications },
    }));
    return paginated(data, total.total, query.page, query.limit);
  }
}
