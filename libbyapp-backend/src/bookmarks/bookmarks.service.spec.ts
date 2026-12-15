import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { PublicationsService } from '../publications/publications.service';
import { BookmarksService } from './bookmarks.service';

describe('BookmarksService', () => {
  function createService() {
    const prisma = {
      publication: { findUnique: jest.fn() },
      bookmark: { create: jest.fn() },
    };
    const publications = { findChapter: jest.fn() };
    return {
      service: new BookmarksService(
        prisma as unknown as PrismaService,
        publications as unknown as PublicationsService,
      ),
      prisma,
      publications,
    };
  }

  it('does not allow bookmarks on hidden books', async () => {
    const { service, prisma, publications } = createService();
    prisma.publication.findUnique.mockResolvedValue(null);

    await expect(
      service.create('reader-id', { publicationId: 'book-id' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(publications.findChapter).not.toHaveBeenCalled();
  });

  it('checks chapter entitlement before creating a bookmark', async () => {
    const { service, prisma, publications } = createService();
    prisma.publication.findUnique.mockResolvedValue({ id: 'book-id' });
    prisma.bookmark.create.mockResolvedValue({ id: 'bookmark-id' });
    publications.findChapter.mockResolvedValue({ id: 'chapter-id' });

    await expect(
      service.create('reader-id', {
        publicationId: 'book-id',
        chapterId: 'chapter-id',
      }),
    ).resolves.toEqual({ id: 'bookmark-id' });
    expect(publications.findChapter).toHaveBeenCalledWith(
      'book-id',
      'chapter-id',
      'reader-id',
    );
  });

  it('does not create a chapter bookmark when access is denied', async () => {
    const { service, prisma, publications } = createService();
    prisma.publication.findUnique.mockResolvedValue({ id: 'book-id' });
    publications.findChapter.mockRejectedValue(new ForbiddenException());

    await expect(
      service.create('reader-id', {
        publicationId: 'book-id',
        chapterId: 'chapter-id',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.bookmark.create).not.toHaveBeenCalled();
  });
});
