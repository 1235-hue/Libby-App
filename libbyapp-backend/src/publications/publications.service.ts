import { Injectable, NotFoundException } from '@nestjs/common';
import { or } from '@prisma/orm-postgres/orm-client';
import { isUUID } from 'class-validator';
import { pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';
import { PublicationQueryDto } from './dto/publication-query.dto';

@Injectable()
export class PublicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PublicationQueryDto) {
    const published = this.prisma.publication.where({ status: 'PUBLISHED' });
    const byType = query.type ? published.where({ type: query.type }) : published;
    const byLanguage = query.language
      ? byType.where({ languageCode: query.language })
      : byType;
    const byCategory = query.category
      ? byLanguage.where((publication) =>
          publication.categories.some((categoryLink) =>
            categoryLink.category.some((category) =>
              category.slug.eq(query.category!),
            ),
          ),
        )
      : byLanguage;
    const searched = query.search
      ? byCategory.where((publication) =>
          or(
            publication.title.ilike(`%${query.search}%`),
            publication.subtitle.ilike(`%${query.search}%`),
            publication.description.ilike(`%${query.search}%`),
          ),
        )
      : byCategory;
    const [publications, total] = await Promise.all([
      searched
        .offset((query.page - 1) * query.limit)
        .limit(query.limit)
        .orderBy((publication) => publication.publishedAt.desc())
        .orderBy((publication) => publication.id.asc())
        .include('language')
        .include('authors', (authors) =>
          authors
            .orderBy((author) => author.position.asc())
            .include('author', (author) =>
              author.select('id', 'name', 'slug'),
            ),
        )
        .include('media', (media) =>
          media
            .where({ role: 'COVER' })
            .orderBy((asset) => asset.createdAt.desc()),
        )
        .include('categories', (categories) =>
          categories
            .orderBy((category) => category.category.name.asc())
            .include('category'),
        )
        .include('tags', (tags) => tags.include('tag'))
        .include('reviews', (reviews) => reviews.count())
        .all(),
      searched.aggregate((aggregate) => ({ total: aggregate.count() })),
    ]);
    const data = publications.map(
      ({ reviews, language, authors, categories, media, ...publication }) => {
        const author = authors[0]?.author;
        const kind =
          publication.type === 'BOOK' || publication.type === 'SERIAL'
            ? 'Book'
            : publication.type === 'ARTICLE'
              ? 'Article'
              : 'Research';

        return {
          id: publication.slug,
          title: publication.title,
          author: author?.name ?? 'Independent creator',
          authorId: author?.id ?? '',
          kind,
          category: categories[0]?.category.name ?? 'Uncategorized',
          language: language.name,
          minutes: publication.estimatedMinutes ?? 0,
          price: publication.priceMinor && publication.priceMinor > 0
            ? 'Premium'
            : 'Free',
          description: publication.description ?? '',
          cover: media[0]?.url ?? '',
        };
      },
    );
    return {
      data,
      meta: {
        page: query.page,
        limit: query.limit,
        total: total.total,
        totalPages: Math.ceil(total.total / query.limit),
      },
    };
  }

  async findBySlugOrId(identifier: string) {
    const publication = await this.prisma.publication
      .where({ status: 'PUBLISHED' })
      .where((publication) =>
        isUUID(identifier)
          ? or(publication.slug.eq(identifier), publication.id.eq(identifier))
          : publication.slug.eq(identifier),
      )
      .include('language')
      .include('authors', (authors) =>
        authors
          .orderBy((author) => author.position.asc())
          .include('author', (author) => author.select('id', 'name', 'slug')),
      )
      .include('media', (media) =>
        media
          .where({ role: 'COVER' })
          .orderBy((asset) => asset.createdAt.desc()),
      )
      .include('categories', (categories) =>
        categories
          .orderBy((category) => category.category.name.asc())
          .include('category'),
      )
      .include('tags', (tags) => tags.include('tag'))
      .include('chapters', (chapters) =>
        chapters
          .select('id', 'title', 'position', 'wordCount')
          .orderBy((chapter) => chapter.position.asc()),
      )
      .first();
    if (!publication) throw new NotFoundException('Publication not found');
    const reviews = await this.prisma.publicationReview
      .where({ publicationId: publication.id })
      .aggregate((aggregate) => ({ total: aggregate.count() }));
    return { ...publication, _count: { reviews: reviews.total } };
  }
}
