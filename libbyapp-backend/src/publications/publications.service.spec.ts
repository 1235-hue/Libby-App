import { PublicationAccess, PublicationType } from '@prisma/client';
import { ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { PublicationsService } from './publications.service';

describe('PublicationsService', () => {
  it('maps database records to the existing frontend publication contract', async () => {
    const publication = {
      slug: 'walkable-city',
      title: 'Measuring a Walkable City',
      type: PublicationType.RESEARCH,
      authors: [{ author: { id: 'author-id', name: 'Elena Rossi' } }],
      categories: [{ category: { name: 'Research' } }],
      language: { name: 'English' },
      estimatedMinutes: 24,
      priceMinor: 125,
      description: 'An original research brief.',
      media: [{ url: 'https://example.test/cover.png' }],
    };
    const prisma = {
      $transaction: jest.fn().mockResolvedValue([[publication], 1]),
      publication: { findMany: jest.fn(), count: jest.fn() },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        PublicationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    const service = moduleRef.get(PublicationsService);

    await expect(service.list({ page: 1, limit: 20 })).resolves.toEqual({
      data: [
        {
          id: 'walkable-city',
          title: 'Measuring a Walkable City',
          author: 'Elena Rossi',
          authorId: 'author-id',
          kind: 'Research',
          category: 'Research',
          language: 'English',
          minutes: 24,
          price: 'Premium',
          description: 'An original research brief.',
          cover: 'https://example.test/cover.png',
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    await moduleRef.close();
  });

  it('limits public searches to published works and applies filters', async () => {
    const prisma = {
      $transaction: jest.fn().mockResolvedValue([[], 0]),
      publication: { findMany: jest.fn(), count: jest.fn() },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        PublicationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    const service = moduleRef.get(PublicationsService);

    await expect(
      service.list({
        page: 2,
        limit: 5,
        search: 'cities',
        type: PublicationType.RESEARCH,
        language: 'en',
        category: 'urbanism',
      }),
    ).resolves.toEqual({
      data: [],
      meta: { page: 2, limit: 5, total: 0, totalPages: 0 },
    });
    expect(prisma.publication.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'PUBLISHED',
          type: 'RESEARCH',
          languageCode: 'en',
        }),
        skip: 5,
        take: 5,
      }),
    );
    await moduleRef.close();
  });

  it('only exposes published chapters on public book routes', async () => {
    const prisma = {
      publication: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'book-id',
          access: 'FREE',
        }),
      },
      publicationChapter: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        PublicationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    const service = moduleRef.get(PublicationsService);

    await expect(service.listChapters('book-slug')).resolves.toEqual({
      access: 'FREE',
      chapters: [],
    });
    expect(prisma.publicationChapter.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { publicationId: 'book-id', status: 'PUBLISHED' },
      }),
    );
    await moduleRef.close();
  });

  it('allows free chapters without an entitlement', async () => {
    const chapter = { id: 'chapter-id', title: 'Free chapter', isFree: true };
    const prisma = {
      publication: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'book-id',
          access: PublicationAccess.FREEMIUM,
        }),
      },
      publicationChapter: { findFirst: jest.fn().mockResolvedValue(chapter) },
    };
    const service = new PublicationsService(prisma as unknown as PrismaService);

    await expect(
      service.findChapter('book-id', 'chapter-id'),
    ).resolves.toEqual(chapter);
  });

  it('denies premium chapters without a valid entitlement', async () => {
    const prisma = {
      publication: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'book-id',
          access: PublicationAccess.PREMIUM,
        }),
      },
      publicationChapter: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'chapter-id',
          isFree: false,
        }),
      },
      purchase: { findFirst: jest.fn().mockResolvedValue(null) },
      entitlement: { findFirst: jest.fn().mockResolvedValue(null) },
      subscription: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const service = new PublicationsService(prisma as unknown as PrismaService);

    await expect(
      service.findChapter('book-id', 'chapter-id', 'reader-id'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows premium chapters with a completed purchase', async () => {
    const chapter = { id: 'chapter-id', isFree: false };
    const prisma = {
      publication: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'book-id',
          access: PublicationAccess.PREMIUM,
        }),
      },
      publicationChapter: { findFirst: jest.fn().mockResolvedValue(chapter) },
      purchase: { findFirst: jest.fn().mockResolvedValue({ id: 'purchase-id' }) },
      entitlement: { findFirst: jest.fn().mockResolvedValue(null) },
      subscription: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const service = new PublicationsService(prisma as unknown as PrismaService);

    await expect(
      service.findChapter('book-id', 'chapter-id', 'reader-id'),
    ).resolves.toEqual(chapter);
  });
});
