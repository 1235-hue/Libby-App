import { Injectable, OnModuleDestroy } from '@nestjs/common';
import type { PostgresClient } from '@prisma/orm-postgres/runtime';
import type { Contract } from '../prisma/contract.js';
import service from '../../service.mjs';

type Binding = ReturnType<typeof service.load>['db'];

/**
 * The app's one database client, loaded once from the Composer service
 * declaration (`service.mjs`). Exposed to the Nest modules as the
 * `PrismaService` provider; every model collection reads through
 * `client.orm.public.<Model>`.
 */
@Injectable()
export class PrismaService implements OnModuleDestroy {
  private binding: Binding | undefined;

  constructor() {
    this.load();
  }

  private load(): Binding {
    return (this.binding ??= service.load().db);
  }

  get client(): PostgresClient<Contract> {
    return this.load().client;
  }

  get user() {
    return this.client.orm.public.User;
  }

  get userProfile() {
    return this.client.orm.public.UserProfile;
  }

  get userPreference() {
    return this.client.orm.public.UserPreference;
  }

  get userFollow() {
    return this.client.orm.public.UserFollow;
  }

  get authSession() {
    return this.client.orm.public.AuthSession;
  }

  get author() {
    return this.client.orm.public.Author;
  }

  get authorFollow() {
    return this.client.orm.public.AuthorFollow;
  }

  get publication() {
    return this.client.orm.public.Publication;
  }

  get publicationAuthor() {
    return this.client.orm.public.PublicationAuthor;
  }

  get publicationChapter() {
    return this.client.orm.public.PublicationChapter;
  }

  get publicationCategory() {
    return this.client.orm.public.PublicationCategory;
  }

  get publicationTag() {
    return this.client.orm.public.PublicationTag;
  }

  get tag() {
    return this.client.orm.public.Tag;
  }

  get mediaAsset() {
    return this.client.orm.public.MediaAsset;
  }

  get category() {
    return this.client.orm.public.Category;
  }

  get readingPlaylist() {
    return this.client.orm.public.ReadingPlaylist;
  }

  get playlistItem() {
    return this.client.orm.public.PlaylistItem;
  }

  get playlistFollow() {
    return this.client.orm.public.PlaylistFollow;
  }

  get libraryEntry() {
    return this.client.orm.public.LibraryEntry;
  }

  get readingProgress() {
    return this.client.orm.public.ReadingProgress;
  }

  get publicationReview() {
    return this.client.orm.public.PublicationReview;
  }

  get readingActivity() {
    return this.client.orm.public.ReadingActivity;
  }

  /** Runs `SELECT 1` against the database; throws when it is unreachable. */
  async ping(): Promise<void> {
    await this.client.execute(
      this.client.raw.sql`SELECT 1`.affectedCount().build(),
    );
  }

  async onModuleDestroy(): Promise<void> {
    if (this.binding) {
      await this.binding.client.close();
    }
  }
}
