import { Test } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { LibraryService } from './library.service';

describe('LibraryService', () => {
  it('only adds published works and remains idempotent', async () => {
    const entry = { userId: 'reader-id', publicationId: 'publication-id' };
    const prisma = {
      publication: { findFirst: jest.fn().mockResolvedValue({ id: entry.publicationId }) },
      libraryEntry: { upsert: jest.fn().mockResolvedValue(entry) },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        LibraryService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    const service = moduleRef.get(LibraryService);

    await expect(
      service.add(entry.userId, entry.publicationId),
    ).resolves.toEqual(entry);
    expect(prisma.publication.findFirst).toHaveBeenCalledWith({
      where: { id: entry.publicationId, status: 'PUBLISHED' },
      select: { id: true },
    });
    expect(prisma.libraryEntry.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_publicationId: {
            userId: entry.userId,
            publicationId: entry.publicationId,
          },
        },
      }),
    );
    await moduleRef.close();
  });
});
