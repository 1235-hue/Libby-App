import { Test } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { PublicationsService } from '../publications/publications.service';
import { ReadingProgressService } from './reading-progress.service';

describe('ReadingProgressService', () => {
  it('upserts progress for a published work with an updated read timestamp', async () => {
    const progress = { percentComplete: 42, currentPage: 12 };
    const prisma = {
      publication: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'publication-id',
          access: 'FREE',
        }),
      },
      readingProgress: { upsert: jest.fn().mockResolvedValue(progress) },
    };
    const publications = { findChapter: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReadingProgressService,
        { provide: PrismaService, useValue: prisma },
        { provide: PublicationsService, useValue: publications },
      ],
    }).compile();
    const service = moduleRef.get(ReadingProgressService);

    await expect(
      service.update('reader-id', 'publication-id', {
        percentComplete: 42,
        currentPage: 12,
      }),
    ).resolves.toEqual(progress);
    expect(prisma.readingProgress.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_publicationId: {
            userId: 'reader-id',
            publicationId: 'publication-id',
          },
        },
        create: expect.objectContaining({
          userId: 'reader-id',
          publicationId: 'publication-id',
          percentComplete: 42,
          currentPage: 12,
          lastReadAt: expect.any(Date),
        }),
      }),
    );
    expect(publications.findChapter).not.toHaveBeenCalled();
    await moduleRef.close();
  });

  it('checks chapter entitlement before saving progress', async () => {
    const prisma = {
      publication: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'publication-id',
          pageCount: null,
          access: 'PREMIUM',
        }),
      },
      readingProgress: { upsert: jest.fn().mockResolvedValue({}) },
    };
    const publications = { findChapter: jest.fn().mockResolvedValue({ id: 'chapter-id' }) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReadingProgressService,
        { provide: PrismaService, useValue: prisma },
        { provide: PublicationsService, useValue: publications },
      ],
    }).compile();
    const service = moduleRef.get(ReadingProgressService);

    await service.update('reader-id', 'publication-id', {
      percentComplete: 10,
      currentChapterId: 'chapter-id',
    });

    expect(publications.findChapter).toHaveBeenCalledWith(
      'publication-id',
      'chapter-id',
      'reader-id',
    );
    await moduleRef.close();
  });

  it('requires a chapter for non-free works when saving progress', async () => {
    const prisma = {
      publication: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'publication-id',
          pageCount: null,
          access: 'PREMIUM',
        }),
      },
      readingProgress: { upsert: jest.fn() },
    };
    const publications = { findChapter: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReadingProgressService,
        { provide: PrismaService, useValue: prisma },
        { provide: PublicationsService, useValue: publications },
      ],
    }).compile();
    const service = moduleRef.get(ReadingProgressService);

    await expect(
      service.update('reader-id', 'publication-id', { percentComplete: 10 }),
    ).rejects.toThrow('A chapter is required to verify access');
    expect(prisma.readingProgress.upsert).not.toHaveBeenCalled();
    await moduleRef.close();
  });

  it('does not save progress when chapter entitlement is denied', async () => {
    const prisma = {
      publication: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'publication-id',
          pageCount: null,
          access: 'PREMIUM',
        }),
      },
      readingProgress: { upsert: jest.fn() },
    };
    const publications = {
      findChapter: jest.fn().mockRejectedValue(new ForbiddenException()),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReadingProgressService,
        { provide: PrismaService, useValue: prisma },
        { provide: PublicationsService, useValue: publications },
      ],
    }).compile();
    const service = moduleRef.get(ReadingProgressService);

    await expect(
      service.update('reader-id', 'publication-id', {
        currentChapterId: 'chapter-id',
        percentComplete: 10,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.readingProgress.upsert).not.toHaveBeenCalled();
    await moduleRef.close();
  });
});
