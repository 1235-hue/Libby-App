import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ChapterStatus,
  DraftStatus,
  Prisma,
  PublicationAccess,
  PublicationStatus,
  PublicationType,
  UserStatus,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { MediaService } from '../media/media.service';
import { CreateBookDto } from './dto/create-book.dto';
import { CreateChapterDto } from './dto/create-chapter.dto';
import { CreateDraftDto } from './dto/create-draft.dto';
import { ReorderChaptersDto } from './dto/reorder-chapters.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { UpdateChapterDto } from './dto/update-chapter.dto';

@Injectable()
export class CreatorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  private async creatorProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, status: true, username: true, profile: true },
    });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Active creator account required');
    }
    if (!['AUTHOR', 'ORGANIZATION', 'ADMIN'].includes(user.role)) {
      throw new ForbiddenException('Author or organization role required');
    }
    const displayName = user.profile?.displayName ?? user.username;
    const authorSlug = `${displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 200) || 'author'}-${userId.slice(0, 8)}`;
    return this.prisma.$transaction(async (transaction) => {
      const author = await transaction.author.upsert({
        where: { userId },
        create: { userId, name: displayName, slug: authorSlug },
        update: {},
      });
      return transaction.creatorProfile.upsert({
        where: { userId },
        create: { userId, authorId: author.id, displayName },
        update: { authorId: author.id },
      });
    });
  }

  async listBooks(userId: string) {
    const profile = await this.creatorProfile(userId);
    if (!profile.authorId) {
      throw new ConflictException('Creator author profile is unavailable');
    }
    return this.prisma.publication.findMany({
      where: {
        type: PublicationType.BOOK,
        authors: { some: { authorId: profile.authorId } },
      },
      include: this.bookInclude,
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getBook(userId: string, bookId: string) {
    return this.ownedBook(userId, bookId);
  }

  async createBook(userId: string, input: CreateBookDto) {
    const profile = await this.creatorProfile(userId);
    if (!profile.authorId) {
      throw new ConflictException('Creator author profile is unavailable');
    }
    const languageCode = input.languageCode ?? 'en';
    await this.validateLanguage(languageCode);
    const access = input.access ?? PublicationAccess.FREE;
    this.validatePrice(access, input.priceMinor, input.currency);
    const id = randomUUID();
    const baseSlug =
      input.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 220) || 'book';
    return this.prisma.publication.create({
      data: {
        id,
        slug: `${baseSlug.slice(0, 210)}-${id.slice(0, 8)}`,
        title: input.title,
        subtitle: input.subtitle,
        description: input.description,
        type: PublicationType.BOOK,
        status: PublicationStatus.DRAFT,
        languageCode,
        isbn: input.isbn,
        pageCount: input.pageCount,
        access,
        priceMinor: input.priceMinor,
        currency: input.currency,
        authors: {
          create: {
            position: 0,
            author: { connect: { id: profile.authorId } },
          },
        },
      },
      include: this.bookInclude,
    });
  }

  async updateBook(userId: string, bookId: string, input: UpdateBookDto) {
    const book = await this.ownedBook(userId, bookId);
    if (input.languageCode !== undefined) {
      await this.validateLanguage(input.languageCode);
    }
    const access = input.access ?? book.access;
    const priceMinor =
      input.priceMinor === undefined ? book.priceMinor : input.priceMinor;
    const currency =
      input.currency === undefined ? book.currency : input.currency;
    this.validatePrice(access, priceMinor, currency);
    const data: Prisma.PublicationUpdateInput = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.subtitle !== undefined) data.subtitle = input.subtitle;
    if (input.description !== undefined) data.description = input.description;
    if (input.languageCode !== undefined) {
      data.language = { connect: { code: input.languageCode } };
    }
    if (input.isbn !== undefined) data.isbn = input.isbn;
    if (input.pageCount !== undefined) data.pageCount = input.pageCount;
    if (input.access !== undefined) data.access = input.access;
    if (input.priceMinor !== undefined) data.priceMinor = input.priceMinor;
    if (input.currency !== undefined) data.currency = input.currency;
    return this.prisma.publication.update({
      where: { id: book.id },
      data,
      include: this.bookInclude,
    });
  }

  async deleteBook(userId: string, bookId: string) {
    const book = await this.ownedBook(userId, bookId);
    const purchaseCount = await this.prisma.purchase.count({
      where: { publicationId: book.id },
    });
    if (purchaseCount > 0) {
      throw new ConflictException(
        'Books with purchase history cannot be deleted; hide the book instead',
      );
    }
    await this.media.removePublicationAssets(book.id);
    await this.prisma.publication.delete({ where: { id: book.id } });
    return { success: true };
  }

  async publishBook(userId: string, bookId: string) {
    const book = await this.ownedBook(userId, bookId);
    this.assertEditableStatus(book.status);
    const publishedChapterCount = await this.prisma.publicationChapter.count({
      where: { publicationId: book.id, status: ChapterStatus.PUBLISHED },
    });
    if (publishedChapterCount === 0) {
      throw new BadRequestException(
        'Publish at least one chapter before publishing this book',
      );
    }
    return this.prisma.publication.update({
      where: { id: book.id },
      data: {
        status: PublicationStatus.PUBLISHED,
        publishedAt: book.publishedAt ?? new Date(),
      },
      include: this.bookInclude,
    });
  }

  async hideBook(userId: string, bookId: string) {
    return this.updateBookStatus(userId, bookId, PublicationStatus.HIDDEN);
  }

  async draftBook(userId: string, bookId: string) {
    return this.updateBookStatus(userId, bookId, PublicationStatus.DRAFT);
  }

  async createChapter(
    userId: string,
    bookId: string,
    input: CreateChapterDto,
  ) {
    const book = await this.ownedBook(userId, bookId);
    const lastChapter = await this.prisma.publicationChapter.findFirst({
      where: { publicationId: book.id },
      orderBy: { position: 'desc' },
      select: { position: true },
    });
    return this.prisma.publicationChapter.create({
      data: {
        publicationId: book.id,
        title: input.title,
        body: input.body,
        isFree: input.isFree ?? true,
        position: (lastChapter?.position ?? -1) + 1,
        wordCount: this.wordCount(input.body),
      },
    });
  }

  async updateChapter(
    userId: string,
    bookId: string,
    chapterId: string,
    input: UpdateChapterDto,
  ) {
    const chapter = await this.ownedChapter(userId, bookId, chapterId);
    if (
      chapter.status === ChapterStatus.PUBLISHED &&
      input.body !== undefined &&
      !input.body?.trim()
    ) {
      throw new BadRequestException(
        'Published chapters must keep their content or be returned to draft',
      );
    }
    return this.prisma.publicationChapter.update({
      where: { id: chapterId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.body !== undefined
          ? { body: input.body, wordCount: this.wordCount(input.body) }
          : {}),
        ...(input.isFree !== undefined ? { isFree: input.isFree } : {}),
      },
    });
  }

  async deleteChapter(userId: string, bookId: string, chapterId: string) {
    const book = await this.ownedBook(userId, bookId);
    await this.ownedChapter(userId, bookId, chapterId);
    await this.prisma.$transaction(async (transaction) => {
      await transaction.publicationChapter.delete({ where: { id: chapterId } });
      await this.normalizeChapterPositions(transaction, book.id);
    });
    return { success: true };
  }

  async reorderChapters(
    userId: string,
    bookId: string,
    input: ReorderChaptersDto,
  ) {
    const book = await this.ownedBook(userId, bookId);
    const chapters = await this.prisma.publicationChapter.findMany({
      where: { publicationId: book.id },
      select: { id: true, position: true },
      orderBy: { position: 'asc' },
    });
    const chapterIds = new Set(chapters.map((chapter) => chapter.id));
    if (
      input.chapterIds.length !== chapters.length ||
      input.chapterIds.some((id) => !chapterIds.has(id))
    ) {
      throw new BadRequestException(
        'Reorder must include every chapter in this book exactly once',
      );
    }
    await this.prisma.$transaction(async (transaction) => {
      const lowestPosition = Math.min(0, ...chapters.map((item) => item.position));
      for (const [index, chapter] of chapters.entries()) {
        await transaction.publicationChapter.update({
          where: { id: chapter.id },
          data: { position: lowestPosition - chapters.length - index - 1 },
        });
      }
      for (const [position, id] of input.chapterIds.entries()) {
        await transaction.publicationChapter.update({
          where: { id },
          data: { position },
        });
      }
    });
    return this.getBook(userId, book.id);
  }

  async publishChapter(userId: string, bookId: string, chapterId: string) {
    const chapter = await this.ownedChapter(userId, bookId, chapterId);
    if (!chapter.body?.trim()) {
      throw new BadRequestException(
        'Add chapter content before publishing this chapter',
      );
    }
    return this.prisma.publicationChapter.update({
      where: { id: chapterId },
      data: {
        status: ChapterStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    });
  }

  async hideChapter(userId: string, bookId: string, chapterId: string) {
    await this.ownedChapter(userId, bookId, chapterId);
    return this.prisma.publicationChapter.update({
      where: { id: chapterId },
      data: { status: ChapterStatus.HIDDEN },
    });
  }

  async draftChapter(userId: string, bookId: string, chapterId: string) {
    await this.ownedChapter(userId, bookId, chapterId);
    return this.prisma.publicationChapter.update({
      where: { id: chapterId },
      data: { status: ChapterStatus.DRAFT, publishedAt: null },
    });
  }

  private async ownedBook(userId: string, bookId: string) {
    await this.creatorProfile(userId);
    const book = await this.prisma.publication.findFirst({
      where: {
        id: bookId,
        type: PublicationType.BOOK,
        authors: { some: { author: { userId } } },
      },
      include: this.bookInclude,
    });
    if (!book) throw new NotFoundException('Book not found');
    return book;
  }

  private async ownedChapter(
    userId: string,
    bookId: string,
    chapterId: string,
  ) {
    await this.ownedBook(userId, bookId);
    const chapter = await this.prisma.publicationChapter.findFirst({
      where: { id: chapterId, publicationId: bookId },
    });
    if (!chapter) throw new NotFoundException('Chapter not found');
    return chapter;
  }

  private async updateBookStatus(
    userId: string,
    bookId: string,
    status: PublicationStatus,
  ) {
    const book = await this.ownedBook(userId, bookId);
    this.assertEditableStatus(book.status);
    return this.prisma.publication.update({
      where: { id: book.id },
      data: {
        status,
        ...(status === PublicationStatus.DRAFT ? { publishedAt: null } : {}),
      },
      include: this.bookInclude,
    });
  }

  private assertEditableStatus(status: PublicationStatus) {
    if (
      status !== PublicationStatus.DRAFT &&
      status !== PublicationStatus.PUBLISHED &&
      status !== PublicationStatus.HIDDEN
    ) {
      throw new ConflictException(
        'This book cannot be republished from its current status',
      );
    }
  }

  private async validateLanguage(languageCode: string) {
    const language = await this.prisma.language.findUnique({
      where: { code: languageCode },
      select: { code: true },
    });
    if (!language) throw new BadRequestException('Unsupported language code');
  }

  private validatePrice(
    access: PublicationAccess,
    priceMinor: number | null | undefined,
    currency: string | null | undefined,
  ) {
    if (
      access !== PublicationAccess.FREE &&
      (!priceMinor || priceMinor <= 0 || !currency)
    ) {
      throw new BadRequestException(
        'Paid books require a positive price and currency',
      );
    }
  }

  private wordCount(body: string | null | undefined) {
    const trimmed = body?.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }

  private async normalizeChapterPositions(
    transaction: Prisma.TransactionClient,
    bookId: string,
  ) {
    const chapters = await transaction.publicationChapter.findMany({
      where: { publicationId: bookId },
      select: { id: true, position: true },
      orderBy: { position: 'asc' },
    });
    const lowestPosition = Math.min(0, ...chapters.map((item) => item.position));
    for (const [index, chapter] of chapters.entries()) {
      await transaction.publicationChapter.update({
        where: { id: chapter.id },
        data: { position: lowestPosition - chapters.length - index - 1 },
      });
    }
    for (const [position, chapter] of chapters.entries()) {
      await transaction.publicationChapter.update({
        where: { id: chapter.id },
        data: { position },
      });
    }
  }

  private readonly bookInclude = {
    authors: {
      include: { author: { select: { id: true, name: true, slug: true } } },
      orderBy: { position: 'asc' as const },
    },
    chapters: { orderBy: { position: 'asc' as const } },
    media: {
      where: { role: 'COVER' as const },
      orderBy: { createdAt: 'desc' as const },
    },
  } satisfies Prisma.PublicationInclude;

  async list(userId: string) {
    const profile = await this.creatorProfile(userId);
    return this.prisma.creatorDraft.findMany({
      where: { creatorProfileId: profile.id },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async create(userId: string, input: CreateDraftDto) {
    const profile = await this.creatorProfile(userId);
    return this.prisma.creatorDraft.create({
      data: {
        creatorProfileId: profile.id,
        userId,
        title: input.title,
        body: input.body,
        status: DraftStatus.DRAFT,
        metadata: {
          type: input.type ?? PublicationType.ARTICLE,
          languageCode: input.languageCode ?? 'en',
        },
      },
    });
  }

  async update(userId: string, draftId: string, input: CreateDraftDto) {
    const draft = await this.prisma.creatorDraft.findFirst({
      where: { id: draftId, userId },
    });
    if (!draft) throw new NotFoundException('Draft not found');
    return this.prisma.creatorDraft.update({
      where: { id: draftId },
      data: {
        title: input.title,
        body: input.body,
        metadata: {
          type: input.type ?? PublicationType.ARTICLE,
          languageCode: input.languageCode ?? 'en',
        },
      },
    });
  }

  async publish(userId: string, draftId: string) {
    const draft = await this.prisma.creatorDraft.findFirst({
      where: { id: draftId, userId },
    });
    if (!draft) throw new NotFoundException('Draft not found');
    const metadata = (draft.metadata as { type?: PublicationType; languageCode?: string }) ?? {};
    return this.prisma.$transaction(async (tx) => {
      const slugBase = draft.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 220);
      const publication = await tx.publication.create({
        data: {
          slug: `${slugBase}-${draft.id.slice(0, 8)}`,
          title: draft.title,
          description: draft.body,
          type: metadata.type ?? PublicationType.ARTICLE,
          status: PublicationStatus.PUBLISHED,
          languageCode: metadata.languageCode ?? 'en',
          publishedAt: new Date(),
        },
      });
      await tx.publicationAuthor.create({
        data: {
          publicationId: publication.id,
          authorId: (await tx.creatorProfile.findUniqueOrThrow({
            where: { userId },
            include: { author: true },
          })).author?.id ?? (await tx.author.create({
            data: {
              userId,
              name: publication.title,
              slug: `creator-${userId.slice(0, 8)}-${publication.id.slice(0, 8)}`,
            },
          })).id,
          position: 0,
        },
      });
      await tx.creatorDraft.update({
        where: { id: draftId },
        data: {
          status: DraftStatus.PUBLISHED,
          submittedAt: new Date(),
          publishedPublicationId: publication.id,
        },
      });
      return publication;
    });
  }

  async archive(userId: string, draftId: string) {
    const draft = await this.prisma.creatorDraft.findFirst({
      where: { id: draftId, userId },
    });
    if (!draft) throw new NotFoundException('Draft not found');
    await this.prisma.creatorDraft.update({
      where: { id: draftId },
      data: { status: DraftStatus.PUBLISHED },
    });
    if (draft.publishedPublicationId) {
      await this.prisma.publication.update({
        where: { id: draft.publishedPublicationId },
        data: { status: PublicationStatus.ARCHIVED },
      });
    }
    return { success: true };
  }
}
