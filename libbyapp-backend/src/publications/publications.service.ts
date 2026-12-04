import { Injectable, NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { or } from '@prisma/orm-postgres/orm-client';
import { pagination } from '../common/pagination.dto';
import { PublicationType } from '../common/prisma-enums';
import { PrismaService } from '../database/prisma.service';
import { PublicationQueryDto } from './dto/publication-query.dto';

@Injectable()
export class PublicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PublicationQueryDto) {
    const collection = this.publishedCollection(query);
    const [publications, total] = await Promise.all([
      collection
        .orderBy((p) => [p.publishedAt.desc(), p.id.asc()])
        .offset(pagination(query.page, query.limit).skip)
        .limit(pagination(query.page, query.limit).take)
        .include('language')
        .include('authors', (a) =>
          a
            .orderBy((pa) => pa.position.asc())
            .include('author', (au) => au.select('id', 'name', 'slug')),
        )
        .include('media', (m) =>
          m.where({ role: 'COVER' }).orderBy((mm) => mm.createdAt.desc()),
        )
        .include('categories', (c) =>
          c.orderBy((cc) => cc.category.name.asc()).include('category'),
        )
        .include('tags', (t) => t.include('tag'))
        .include('reviews', (r) => r.count())
        .all(),
      collection.aggregate((a) => ({ total: a.count() })),
    ]);
    const count = total.total;
    const data = publications.map((publication) => {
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
        category: publication.categories[0]?.category.name ?? 'Uncategorized',
        language: publication.language.name,
        minutes: publication.estimatedMinutes ?? 0,
        price:
          publication.priceMinor && publication.priceMinor > 0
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
        total: count,
        totalPages: Math.ceil(count / query.limit),
      },
    };
  }

  async findBySlugOrId(identifier: string) {
    const predicates: Array<ReturnType<never>> = [];
    void predicates;
    let lookup = this.publishedCollection({} as PublicationQueryDto);
    if (isUUID(identifier)) {
      lookup = lookup.where((p) =>
        or(p.slug.eq(identifier), p.id.eq(identifier)),
      );
    } else {
      lookup = lookup.where((p) => p.slug.eq(identifier));
    }
    const publication = await lookup
      .include('language')
      .include('authors', (a) =>
        a
          .orderBy((pa) => pa.position.asc())
          .include('author', (au) => au.select('id', 'name', 'slug')),
      )
      .include('media', (m) =>
        m.where({ role: 'COVER' }).orderBy((mm) => mm.createdAt.desc()),
      )
      .include('categories', (c) =>
        c.orderBy((cc) => cc.category.name.asc()).include('category'),
      )
      .include('tags', (t) => t.include('tag'))
      .include('reviews', (r) => r.count())
      .include('chapters', (ch) =>
        ch
          .select('id', 'title', 'position', 'wordCount')
          .orderBy((c) => c.position.asc()),
      )
      .first();
    if (!publication) throw new NotFoundException('Publication not found');
    const { reviews, ...rest } = publication;
    return { ...rest, _count: { reviews } };
  }

  private publishedCollection(query: PublicationQueryDto) {
    let filtered = this.prisma.orm.public.Publication.where({
      status: 'PUBLISHED',
    });
    if (query.type) filtered = filtered.where({ type: query.type });
    if (query.language) filtered = filtered.where({ languageCode: query.language });
    if (query.category) {
      filtered = filtered.where((p) =>
        p.categories.some((pc) => pc.category.slug.eq(query.category)),
      );
    }
    if (query.search) {
      const term = `%${query.search}%`;
      filtered = filtered.where((p) =>
        or(
          p.title.ilike(term),
          p.subtitle.ilike(term),
          p.description.ilike(term),
        ),
      );
    }
    return filtered;
  }
}
