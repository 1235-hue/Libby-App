import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AuthorsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto) {
    const where = query.search
      ? { name: { contains: query.search, mode: 'insensitive' as const } }
      : {};
    const [data, total] = await this.prisma.$transaction([
      this.prisma.author.findMany({
        where,
        ...pagination(query.page, query.limit),
        orderBy: { name: 'asc' },
        include: {
          _count: { select: { followers: true, publications: true } },
        },
      }),
      this.prisma.author.count({ where }),
    ]);
    return paginated(data, total, query.page, query.limit);
  }

  async findBySlug(slug: string) {
    const author = await this.prisma.author.findUnique({
      where: { slug },
      include: {
        publications: {
          where: { publication: { status: 'PUBLISHED' } },
          include: { publication: { include: { media: { where: { role: 'COVER' } } } } },
          orderBy: { position: 'asc' },
        },
        _count: { select: { followers: true, publications: true } },
      },
    });
    if (!author) throw new NotFoundException('Author not found');
    return author;
  }
}
