import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { getDb } from './db';
import { createFacade } from './prisma-facade';

type Facade = ReturnType<typeof createFacade>;

/**
 * Exposes the Prisma-shaped data API the services use, backed by the Prisma 8
 * client from the Composer service declaration. Built lazily so importing this
 * module never touches the runtime context (tests replace this provider).
 */
@Injectable()
export class PrismaService implements OnModuleDestroy {
  private facade?: Facade;

  private get f(): Facade {
    return (this.facade ??= createFacade(getDb()) as Facade);
  }

  get user() {
    return this.f.user;
  }
  get authSession() {
    return this.f.authSession;
  }
  get publication() {
    return this.f.publication;
  }
  get publicationChapter() {
    return this.f.publicationChapter;
  }
  get publicationAuthor() {
    return this.f.publicationAuthor;
  }
  get publicationCategory() {
    return this.f.publicationCategory;
  }
  get publicationTag() {
    return this.f.publicationTag;
  }
  get mediaAsset() {
    return this.f.mediaAsset;
  }
  get author() {
    return this.f.author;
  }
  get category() {
    return this.f.category;
  }
  get tag() {
    return this.f.tag;
  }
  get language() {
    return this.f.language;
  }
  get readingPlaylist() {
    return this.f.readingPlaylist;
  }
  get playlistItem() {
    return this.f.playlistItem;
  }
  get playlistFollow() {
    return this.f.playlistFollow;
  }
  get libraryEntry() {
    return this.f.libraryEntry;
  }
  get readingProgress() {
    return this.f.readingProgress;
  }
  get userProfile() {
    return this.f.userProfile;
  }
  get userPreference() {
    return this.f.userPreference;
  }
  get userFollow() {
    return this.f.userFollow;
  }
  get readingActivity() {
    return this.f.readingActivity;
  }
  get $transaction() {
    return this.f.$transaction;
  }
  get $queryRaw() {
    return this.f.$queryRaw;
  }

  async onModuleDestroy(): Promise<void> {
    await this.f.$disconnect();
  }
}
