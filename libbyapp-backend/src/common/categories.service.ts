import { Injectable } from '@nestjs/common';
import { PaginationDto, paginated, pagination } from './pagination.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto) {
    const filtered = query.search
      ? this.prisma.category.where((category) =>
          category.name.ilike(`%${query.search}%`),
        )
      : this.prisma.category;
    const [data, total] = await Promise.all([
      filtered
        .offset((query.page - 1) * query.limit)
        .limit(query.limit)
        .orderBy((category) => category.name.asc())
        .include('parent')
        .include('publications', (publications) => publications.count())
        .all(),
      filtered.aggregate((aggregate) => ({ total: aggregate.count() })),
    ]);
    const rows = data.map(({ publications, ...category }) => ({
      ...category,
      _count: { publications },
    }));
    return paginated(rows, total.total, query.page, query.limit);
  }
}
