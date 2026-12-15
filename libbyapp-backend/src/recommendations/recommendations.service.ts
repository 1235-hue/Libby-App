import { Injectable, NotFoundException } from '@nestjs/common';
import { PublicationStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class RecommendationsService {
  constructor(private readonly prisma: PrismaService) {}

  async forYou(userId?: string) {
    if (!userId) return this.trending();
    const [saved, progress, follows] = await Promise.all([
      this.prisma.libraryEntry.findMany({
        where: { userId },
        include: { publication: { include: { categories: true, authors: true } } },
      }),
      this.prisma.readingProgress.findMany({
        where: { userId },
        include: { publication: { include: { categories: true, authors: true } } },
      }),
      this.prisma.authorFollow.findMany({
        where: { userId },
        select: { authorId: true },
      }),
    ]);
    const readIds = new Set([
      ...saved.map((item) => item.publicationId),
      ...progress.map((item) => item.publicationId),
    ]);
    const categoryIds = new Set([
      ...saved.flatMap((item) => item.publication.categories.map((value) => value.categoryId)),
      ...progress.flatMap((item) => item.publication.categories.map((value) => value.categoryId)),
    ]);
    const authorIds = new Set([
      ...saved.flatMap((item) => item.publication.authors.map((value) => value.authorId)),
      ...progress.flatMap((item) => item.publication.authors.map((value) => value.authorId)),
      ...follows.map((item) => item.authorId),
    ]);
    const publications = await this.prisma.publication.findMany({
      where: { status: PublicationStatus.PUBLISHED },
      include: {
        authors: { include: { author: true } },
        categories: { include: { category: true } },
        media: { where: { role: 'COVER' } },
        _count: { select: { libraryEntries: true, reviews: true } },
      },
      take: 100,
    });
    const ranked = publications
      .filter((publication) => !readIds.has(publication.id))
      .map((publication) => {
        let score =
          publication._count.libraryEntries * 2 +
          publication._count.reviews;
        if (publication.categories.some((value) => categoryIds.has(value.categoryId))) score += 8;
        if (publication.authors.some((value) => authorIds.has(value.authorId))) score += 12;
        return { publication, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)
      .map((item) => item.publication);
    return ranked.length ? ranked : this.trending();
  }

  async trending() {
    return this.prisma.publication.findMany({
      where: { status: PublicationStatus.PUBLISHED },
      include: {
        authors: { include: { author: true } },
        categories: { include: { category: true } },
        media: { where: { role: 'COVER' } },
        _count: { select: { libraryEntries: true, reviews: true } },
      },
      orderBy: [
        { libraryEntries: { _count: 'desc' } },
        { reviews: { _count: 'desc' } },
        { publishedAt: 'desc' },
      ],
      take: 20,
    });
  }

  async similar(publicationId: string) {
    const publication = await this.prisma.publication.findUnique({
      where: { id: publicationId },
      include: { categories: true, authors: true },
    });
    if (!publication) throw new NotFoundException('Publication not found');
    const categoryIds = publication.categories.map((item) => item.categoryId);
    const authorIds = publication.authors.map((item) => item.authorId);
    return this.prisma.publication.findMany({
      where: {
        status: PublicationStatus.PUBLISHED,
        id: { not: publicationId },
        OR: [
          { categories: { some: { categoryId: { in: categoryIds } } } },
          { authors: { some: { authorId: { in: authorIds } } } },
        ],
      },
      include: {
        authors: { include: { author: true } },
        categories: { include: { category: true } },
        media: { where: { role: 'COVER' } },
      },
      take: 20,
    });
  }

  async byAuthor(authorId: string) {
    const author = await this.prisma.author.findUnique({
      where: { id: authorId },
      select: { id: true },
    });
    if (!author) throw new NotFoundException('Author not found');
    return this.prisma.publication.findMany({
      where: {
        status: PublicationStatus.PUBLISHED,
        authors: { some: { authorId } },
      },
      include: {
        authors: { include: { author: true } },
        categories: { include: { category: true } },
        media: { where: { role: 'COVER' } },
      },
      orderBy: { publishedAt: 'desc' },
      take: 20,
    });
  }
}
