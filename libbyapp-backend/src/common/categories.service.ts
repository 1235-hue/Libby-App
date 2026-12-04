import { Injectable } from '@nestjs/common';
import { PaginationDto, paginated, pagination } from './pagination.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto) {
    const where = query.search
      ? { name: { contains: query.search, mode: 'insensitive' as const } }
      : {};
    const [data, total] = await this.prisma.$transaction([
      this.prisma.category.findMany({
        where,
        ...pagination(query.page, query.limit),
        orderBy: { name: 'asc' },
        include: { parent: true, _count: { select: { publications: true } } },
      }),
      this.prisma.category.count({ where }),
    ]);
    return paginated(data, total, query.page, query.limit);
  }
}
