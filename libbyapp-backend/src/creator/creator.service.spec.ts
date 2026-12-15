import { ForbiddenException, NotFoundException, BadRequestException } from '@nestjs/common';
import { ChapterStatus, PublicationAccess, PublicationStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { MediaService } from '../media/media.service';
import { CreatorService } from './creator.service';

describe('CreatorService publishing workflow', () => {
  const userId = '00000000-0000-4000-8000-000000000001';
  const bookId = '00000000-0000-4000-8000-000000000002';
  const chapterId = '00000000-0000-4000-8000-000000000003';
  const author = { id: '00000000-0000-4000-8000-000000000004' };
  const profile = {
    id: '00000000-0000-4000-8000-000000000005',
    authorId: author.id,
  };
  const book = {
    id: bookId,
    access: PublicationAccess.FREE,
    status: PublicationStatus.DRAFT,
    publishedAt: null,
    chapters: [],
    media: [],
    authors: [],
  };

  function createService() {
    const transaction = {
      author: { upsert: jest.fn().mockResolvedValue(author) },
      creatorProfile: { upsert: jest.fn().mockResolvedValue(profile) },
      publicationChapter: {
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    const prisma = {
      $transaction: jest.fn(
        (callback: (tx: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
      user: {
        findUnique: jest.fn().mockResolvedValue({
          role: 'AUTHOR',
          status: 'ACTIVE',
          username: 'writer',
          profile: { displayName: 'Writer' },
        }),
      },
      author: {},
      creatorProfile: {},
      language: { findUnique: jest.fn().mockResolvedValue({ code: 'en' }) },
      publication: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue(book),
        create: jest.fn().mockResolvedValue(book),
        update: jest.fn().mockResolvedValue(book),
        delete: jest.fn().mockResolvedValue(book),
      },
      publicationChapter: {
        count: jest.fn().mockResolvedValue(0),
        findFirst: jest.fn().mockResolvedValue({ id: chapterId, body: 'Chapter text' }),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockResolvedValue({ id: chapterId }),
        update: jest.fn().mockResolvedValue({ id: chapterId }),
        delete: jest.fn().mockResolvedValue({ id: chapterId }),
      },
      purchase: { count: jest.fn().mockResolvedValue(0) },
    };
    const media = { removePublicationAssets: jest.fn().mockResolvedValue(undefined) };
    return {
      service: new CreatorService(
        prisma as unknown as PrismaService,
        media as unknown as MediaService,
      ),
      prisma,
      transaction,
      media,
    };
  }

  it('creates an owned book in draft state with a linked author', async () => {
    const { service, prisma } = createService();
    await service.createBook(userId, { title: 'The First Book' });

    expect(prisma.publication.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'The First Book',
          type: 'BOOK',
          status: 'DRAFT',
          languageCode: 'en',
          authors: {
            create: {
              position: 0,
              author: { connect: { id: author.id } },
            },
          },
        }),
      }),
    );
  });

  it('does not allow a reader role to enter Creator Studio', async () => {
    const { service, prisma } = createService();
    prisma.user.findUnique.mockResolvedValue({
      role: 'READER',
      status: 'ACTIVE',
      username: 'reader',
      profile: null,
    });

    await expect(service.listBooks(userId)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.publication.findMany).not.toHaveBeenCalled();
  });

  it('requires a published chapter before publishing a book', async () => {
    const { service, prisma } = createService();

    await expect(service.publishBook(userId, bookId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.publicationChapter.count).toHaveBeenCalledWith({
      where: { publicationId: bookId, status: ChapterStatus.PUBLISHED },
    });
    expect(prisma.publication.update).not.toHaveBeenCalled();
  });

  it('rejects publishing a chapter with no content', async () => {
    const { service, prisma } = createService();
    prisma.publicationChapter.findFirst.mockResolvedValue({
      id: chapterId,
      body: '  ',
    });

    await expect(
      service.publishChapter(userId, bookId, chapterId),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.publicationChapter.update).not.toHaveBeenCalled();
  });

  it('rejects reordering with chapter ids from another book', async () => {
    const { service, prisma } = createService();
    prisma.publicationChapter.findMany.mockResolvedValue([
      { id: chapterId, position: 0 },
    ]);

    await expect(
      service.reorderChapters(userId, bookId, {
        chapterIds: ['00000000-0000-4000-8000-000000000099'],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.publicationChapter.update).not.toHaveBeenCalled();
  });

  it('prevents deleting books with purchase history', async () => {
    const { service, prisma, media } = createService();
    prisma.purchase.count.mockResolvedValue(1);

    await expect(service.deleteBook(userId, bookId)).rejects.toThrow(
      'Books with purchase history cannot be deleted',
    );
    expect(media.removePublicationAssets).not.toHaveBeenCalled();
    expect(prisma.publication.delete).not.toHaveBeenCalled();
  });

  it('sets hidden book state without removing its data', async () => {
    const { service, prisma } = createService();
    await service.hideBook(userId, bookId);

    expect(prisma.publication.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: bookId },
        data: { status: PublicationStatus.HIDDEN },
      }),
    );
    expect(prisma.publication.delete).not.toHaveBeenCalled();
  });

  it('does not disclose books the current author does not own', async () => {
    const { service, prisma } = createService();
    prisma.publication.findFirst.mockResolvedValue(null);

    await expect(service.getBook(userId, bookId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
