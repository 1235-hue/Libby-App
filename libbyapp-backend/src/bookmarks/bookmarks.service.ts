import { Injectable, NotFoundException } from '@nestjs/common';
import { PublicationStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { PublicationsService } from '../publications/publications.service';
import { CreateBookmarkDto } from './dto/create-bookmark.dto';

@Injectable()
export class BookmarksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly publications: PublicationsService,
  ) {}

  list(userId: string) {
    return this.prisma.bookmark.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        publication: { select: { id: true, slug: true, title: true } },
        chapter: { select: { id: true, title: true, position: true } },
      },
    });
  }

  async create(userId: string, input: CreateBookmarkDto) {
    const publication = await this.prisma.publication.findUnique({
      where: {
        id: input.publicationId,
        status: PublicationStatus.PUBLISHED,
      },
      select: { id: true },
    });
    if (!publication) throw new NotFoundException('Publication not found');
    if (input.chapterId) {
      await this.publications.findChapter(
        input.publicationId,
        input.chapterId,
        userId,
      );
    }
    return this.prisma.bookmark.create({ data: { userId, ...input } });
  }

  async remove(userId: string, bookmarkId: string): Promise<{ success: true }> {
    const removed = await this.prisma.bookmark.deleteMany({
      where: { id: bookmarkId, userId },
    });
    if (removed.count !== 1) throw new NotFoundException('Bookmark not found');
    return { success: true };
  }
}
