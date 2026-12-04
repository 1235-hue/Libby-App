import { Test } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { ReadingProgressService } from './reading-progress.service';

describe('ReadingProgressService', () => {
  it('upserts progress for a published work with an updated read timestamp', async () => {
    const progress = { percentComplete: 42, currentPage: 12 };
    const prisma = {
      publication: { findFirst: jest.fn().mockResolvedValue({ id: 'publication-id' }) },
      readingProgress: { upsert: jest.fn().mockResolvedValue(progress) },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReadingProgressService,
        { provide: PrismaService, useValue: prisma },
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
    await moduleRef.close();
  });
});
