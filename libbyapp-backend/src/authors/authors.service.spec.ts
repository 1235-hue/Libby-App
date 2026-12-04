import { Test } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { AuthorsService } from './authors.service';

describe('AuthorsService', () => {
  it('returns a paginated case-insensitive search result', async () => {
    const author = { id: 'author-id', name: 'Amara Nwosu' };
    const prisma = {
      $transaction: jest.fn().mockResolvedValue([[author], 1]),
      author: { findMany: jest.fn(), count: jest.fn() },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthorsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    const service = moduleRef.get(AuthorsService);

    await expect(
      service.list({ page: 1, limit: 10, search: '  Amara ' }),
    ).resolves.toEqual({
      data: [author],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    expect(prisma.author.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { name: { contains: '  Amara ', mode: 'insensitive' } },
        skip: 0,
        take: 10,
      }),
    );
    await moduleRef.close();
  });
});
