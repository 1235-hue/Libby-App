import { Injectable, NotFoundException } from '@nestjs/common';
import { PublicationStatus, PublicationType, Prisma } from '../database/prisma-client';
import { isUUID } from 'class-validator';
import { pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';
import { PublicationQueryDto } from './dto/publication-query.dto';

@Injectable()
export class PublicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PublicationQueryDto) {
    const where: Prisma.PublicationWhereInput = {
      status: PublicationStatus.PUBLISHED,
      ...(query.type ? { type: query.type } : {}),
      ...(query.language ? { languageCode: query.language } : {}),
      ...(query.category
        ? { categories: { some: { category: { slug: query.category } } } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { subtitle: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [publications, total] = await this.prisma.$transaction([
      this.prisma.publication.findMany({
        where,
        ...pagination(query.page, query.limit),
        orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
        include: this.publicationSummary,
      }),
      this.prisma.publication.count({ where }),
    ]);
    const data = publications.map((publication: any) => {
      const author = publication.authors[0]?.author;
      const kind =
        publication.type === PublicationType.BOOK ||
        publication.type === PublicationType.SERIAL
          ? 'Book'
          : publication.type === PublicationType.ARTICLE
            ? 'Article'
            : 'Research';

      return {
        id: publication.slug,
        title: publication.title,
        author: author?.name ?? 'Independent creator',
        authorId: author?.id ?? '',
        kind,
        category:
          publication.categories[0]?.category.name ?? 'Uncategorized',
        language: publication.language.name,
        minutes: publication.estimatedMinutes ?? 0,
        price: publication.priceMinor && publication.priceMinor > 0
          ? 'Premium'
          : 'Free',
        description: publication.description ?? '',
        cover: publication.media[0]?.url ?? '',
      };
    });
    return {
      data,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findBySlugOrId(identifier: string) {
    const publication = await this.prisma.publication.findFirst({
      where: {
        status: PublicationStatus.PUBLISHED,
        OR: [
          { slug: identifier },
          ...(isUUID(identifier) ? [{ id: identifier }] : []),
        ],
      },
      include: {
        ...this.publicationSummary,
        chapters: {
          select: { id: true, title: true, position: true, wordCount: true },
          orderBy: { position: 'asc' },
        },
      },
    });
    if (!publication) throw new NotFoundException('Publication not found');
    return publication;
  }

  private readonly publicationSummary = {
    language: true,
    authors: {
      include: { author: { select: { id: true, name: true, slug: true } } },
      orderBy: { position: 'asc' as const },
    },
    media: {
      where: { role: 'COVER' as const },
      orderBy: { createdAt: 'desc' as const },
    },
    categories: {
      include: { category: true },
      orderBy: { category: { name: 'asc' as const } },
    },
    tags: { include: { tag: true } },
    _count: { select: { reviews: true } },
  } satisfies Prisma.PublicationInclude;
}
