#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1097bd995c79bb591386135ce6d0d0a2fce9a19342b3e17d9b0a6e88509fa224/contract';
import endContract from '../../snapshots/1097bd995c79bb591386135ce6d0d0a2fce9a19342b3e17d9b0a6e88509fa224/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ActivityType',
        members: [
          'STARTED_READING',
          'FINISHED_READING',
          'REVIEWED',
          'CREATED_PLAYLIST',
          'ADDED_TO_LIBRARY',
        ],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'AuthorRole',
        members: ['AUTHOR', 'EDITOR', 'TRANSLATOR', 'ILLUSTRATOR'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ClubRole',
        members: ['HOST', 'MODERATOR', 'MEMBER'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'DraftStatus',
        members: ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PUBLISHED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'MediaRole',
        members: ['COVER', 'THUMBNAIL', 'AUDIO', 'ATTACHMENT'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'NotificationType',
        members: ['FOLLOW', 'PLAYLIST_FOLLOW', 'REVIEW_REACTION', 'CLUB_INVITATION', 'SYSTEM'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'OrganizationRole',
        members: ['OWNER', 'ADMIN', 'EDITOR', 'MEMBER'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'PlaylistVisibility',
        members: ['PUBLIC', 'UNLISTED', 'PRIVATE'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'PublicationStatus',
        members: ['DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED', 'REMOVED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'PublicationType',
        members: ['BOOK', 'ARTICLE', 'RESEARCH', 'SERIAL'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'PurchaseStatus',
        members: ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED', 'CANCELLED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ReactionType',
        members: ['LIKE', 'HELPFUL'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ReportReason',
        members: ['COPYRIGHT', 'HARASSMENT', 'SPAM', 'INAPPROPRIATE', 'OTHER'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ReportStatus',
        members: ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'UserStatus',
        members: ['ACTIVE', 'SUSPENDED', 'DELETED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'Visibility',
        members: ['PUBLIC', 'FOLLOWERS', 'PRIVATE'],
      }),
      this.createTable({
        schema: 'public',
        table: 'audit_events',
        columns: [
          col('action', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('actorId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('entityId', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('entityType', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('metadata', 'jsonb', {
            notNull: true,
            default: lit({}),
            codecRef: { codecId: 'pg/jsonb@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'auth_sessions',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lastUsedAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('refreshTokenHash', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('revokedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'author_follows',
        columns: [
          col('authorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['userId', 'authorId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'authors',
        columns: [
          col('bio', 'character varying(5000)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 5000 } },
          }),
          col('countryCode', 'character(2)', {
            codecRef: { codecId: 'sql/char@1', typeParams: { length: 2 } },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('slug', 'character varying(220)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 220 } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('websiteUrl', 'character varying(2048)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 2048 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'book_club_members',
        columns: [
          col('clubId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('joinedAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('role', '"ClubRole"', {
            notNull: true,
            default: lit('MEMBER'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ClubRole' } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['clubId', 'userId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'book_clubs',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'character varying(3000)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3000 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'character varying(160)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 160 } },
          }),
          col('organizationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('ownerId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('visibility', '"Visibility"', {
            notNull: true,
            default: lit('PUBLIC'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'Visibility' } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'bookmarks',
        columns: [
          col('chapterId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('label', 'character varying(200)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('locator', 'character varying(500)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 500 } },
          }),
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'categories',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('parentId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('slug', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'comment_reactions',
        columns: [
          col('commentId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('type', '"ReactionType"', {
            notNull: true,
            default: lit('LIKE'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ReactionType' } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['userId', 'commentId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'copyright_reports',
        columns: [
          col('claimantEmail', 'character varying(320)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 320 } },
          }),
          col('claimantName', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('evidenceUrl', 'character varying(2048)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 2048 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('publicationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('reporterId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('resolvedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('status', '"ReportStatus"', {
            notNull: true,
            default: lit('OPEN'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ReportStatus' } },
          }),
          col('workDescription', 'character varying(3000)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3000 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'creator_drafts',
        columns: [
          col('body', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('creatorProfileId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('metadata', 'jsonb', {
            notNull: true,
            default: lit({}),
            codecRef: { codecId: 'pg/jsonb@1' },
          }),
          col('publishedPublicationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', '"DraftStatus"', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'DraftStatus' } },
          }),
          col('submittedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('title', 'character varying(300)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 300 } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'creator_profiles',
        columns: [
          col('authorId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('biography', 'character varying(5000)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 5000 } },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('displayName', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('payoutProviderRef', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('verifiedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'highlights',
        columns: [
          col('chapterId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('locator', 'character varying(500)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 500 } },
          }),
          col('privateNote', 'character varying(5000)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 5000 } },
          }),
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('text', 'character varying(5000)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 5000 } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'languages',
        columns: [
          col('code', 'character varying(16)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 16 } },
          }),
          col('name', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
        ],
        constraints: [primaryKey(['code'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'library_entries',
        columns: [
          col('addedAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'media_assets',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('height', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('mimeType', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('provider', 'character varying(50)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
          }),
          col('providerAssetId', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('publicationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('role', '"MediaRole"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'MediaRole' } },
          }),
          col('sizeBytes', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('url', 'character varying(2048)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 2048 } },
          }),
          col('width', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'moderation_reports',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('details', 'character varying(5000)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 5000 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('publicationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('reason', '"ReportReason"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ReportReason' } },
          }),
          col('reporterId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('resolvedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('status', '"ReportStatus"', {
            notNull: true,
            default: lit('OPEN'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ReportStatus' } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'notifications',
        columns: [
          col('actorId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('payload', 'jsonb', {
            notNull: true,
            default: lit({}),
            codecRef: { codecId: 'pg/jsonb@1' },
          }),
          col('readAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('recipientId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('type', '"NotificationType"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'NotificationType' } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'organization_members',
        columns: [
          col('joinedAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('organizationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('role', '"OrganizationRole"', {
            notNull: true,
            default: lit('MEMBER'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'OrganizationRole' } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['organizationId', 'userId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'organizations',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'character varying(3000)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3000 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('slug', 'character varying(220)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 220 } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'payment_records',
        columns: [
          col('amountMinor', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('currency', 'character(3)', {
            notNull: true,
            codecRef: { codecId: 'sql/char@1', typeParams: { length: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('provider', 'character varying(50)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
          }),
          col('providerPaymentRef', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('purchaseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', 'character varying(50)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'playlist_follows',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('playlistId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['userId', 'playlistId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'playlist_items',
        columns: [
          col('addedAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('playlistId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['playlistId', 'publicationId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'publication_authors',
        columns: [
          col('authorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('position', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('role', '"AuthorRole"', {
            notNull: true,
            default: lit('AUTHOR'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'AuthorRole' } },
          }),
        ],
        constraints: [primaryKey(['publicationId', 'authorId', 'role'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'publication_categories',
        columns: [
          col('categoryId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['publicationId', 'categoryId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'publication_chapters',
        columns: [
          col('body', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('title', 'character varying(300)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 300 } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('wordCount', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'publication_reviews',
        columns: [
          col('body', 'character varying(5000)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 5000 } },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('rating', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('visibility', '"Visibility"', {
            notNull: true,
            default: lit('PUBLIC'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'Visibility' } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'publication_tags',
        columns: [
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('tagId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['publicationId', 'tagId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'publications',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('currency', 'character(3)', {
            codecRef: { codecId: 'sql/char@1', typeParams: { length: 3 } },
          }),
          col('description', 'character varying(10000)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10000 } },
          }),
          col('estimatedMinutes', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isbn', 'character varying(17)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 17 } },
          }),
          col('languageCode', 'character varying(16)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 16 } },
          }),
          col('pageCount', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('priceMinor', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('publishedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('slug', 'character varying(240)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 240 } },
          }),
          col('status', '"PublicationStatus"', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'PublicationStatus' } },
          }),
          col('subtitle', 'character varying(500)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 500 } },
          }),
          col('title', 'character varying(300)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 300 } },
          }),
          col('type', '"PublicationType"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'PublicationType' } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchases',
        columns: [
          col('amountMinor', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('currency', 'character(3)', {
            notNull: true,
            codecRef: { codecId: 'sql/char@1', typeParams: { length: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', '"PurchaseStatus"', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'PurchaseStatus' } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'reading_activities',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('publicationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('type', '"ActivityType"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ActivityType' } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('visibility', '"Visibility"', {
            notNull: true,
            default: lit('FOLLOWERS'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'Visibility' } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'reading_playlists',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'character varying(2000)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 2000 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'character varying(160)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 160 } },
          }),
          col('ownerId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('visibility', '"PlaylistVisibility"', {
            notNull: true,
            default: lit('PUBLIC'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'PlaylistVisibility' } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'reading_progress',
        columns: [
          col('currentChapterId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('currentPage', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lastReadAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('percentComplete', 'numeric(5,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 5, scale: 2 } },
          }),
          col('publicationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('startedAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'review_comments',
        columns: [
          col('body', 'character varying(3000)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3000 } },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('reviewId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'review_reactions',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('reviewId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('type', '"ReactionType"', {
            notNull: true,
            default: lit('LIKE'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ReactionType' } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['userId', 'reviewId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'tags',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('slug', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'user_follows',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('followerId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('followingId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['followerId', 'followingId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'user_preferences',
        columns: [
          col('activityVisibility', '"Visibility"', {
            notNull: true,
            default: lit('FOLLOWERS'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'Visibility' } },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('emailNotifications', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('languageCode', 'character varying(16)', {
            notNull: true,
            default: lit('en'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 16 } },
          }),
          col('profileVisibility', '"Visibility"', {
            notNull: true,
            default: lit('PUBLIC'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'Visibility' } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'user_profiles',
        columns: [
          col('avatarUrl', 'character varying(2048)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 2048 } },
          }),
          col('bio', 'character varying(1000)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 1000 } },
          }),
          col('countryCode', 'character(2)', {
            codecRef: { codecId: 'sql/char@1', typeParams: { length: 2 } },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('displayName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('websiteUrl', 'character varying(2048)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 2048 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'users',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'character varying(320)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 320 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('passwordHash', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('status', '"UserStatus"', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'UserStatus' } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('username', 'character varying(32)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 32 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'audit_events',
        index: 'audit_events_actorId_createdAt_idx',
        columns: ['actorId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'audit_events',
        index: 'audit_events_entityType_entityId_createdAt_idx',
        columns: ['entityType', 'entityId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'auth_sessions',
        index: 'auth_sessions_expiresAt_idx',
        columns: ['expiresAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'auth_sessions',
        index: 'auth_sessions_refreshTokenHash_key',
        columns: ['refreshTokenHash'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'auth_sessions',
        index: 'auth_sessions_userId_expiresAt_idx',
        columns: ['userId', 'expiresAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'author_follows',
        index: 'author_follows_authorId_createdAt_idx',
        columns: ['authorId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'authors',
        index: 'authors_name_idx',
        columns: ['name'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'authors',
        index: 'authors_slug_key',
        columns: ['slug'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'authors',
        index: 'authors_userId_key',
        columns: ['userId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'book_club_members',
        index: 'book_club_members_userId_joinedAt_idx',
        columns: ['userId', 'joinedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'book_clubs',
        index: 'book_clubs_organizationId_createdAt_idx',
        columns: ['organizationId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'book_clubs',
        index: 'book_clubs_visibility_createdAt_idx',
        columns: ['visibility', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'bookmarks',
        index: 'bookmarks_userId_publicationId_createdAt_idx',
        columns: ['userId', 'publicationId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'categories',
        index: 'categories_name_key',
        columns: ['name'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'categories',
        index: 'categories_parentId_idx',
        columns: ['parentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'categories',
        index: 'categories_slug_key',
        columns: ['slug'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'comment_reactions',
        index: 'comment_reactions_commentId_createdAt_idx',
        columns: ['commentId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'copyright_reports',
        index: 'copyright_reports_status_createdAt_idx',
        columns: ['status', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'creator_drafts',
        index: 'creator_drafts_creatorProfileId_status_updatedAt_idx',
        columns: ['creatorProfileId', 'status', 'updatedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'creator_drafts',
        index: 'creator_drafts_publishedPublicationId_key',
        columns: ['publishedPublicationId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'creator_drafts',
        index: 'creator_drafts_userId_updatedAt_idx',
        columns: ['userId', 'updatedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'creator_profiles',
        index: 'creator_profiles_authorId_key',
        columns: ['authorId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'creator_profiles',
        index: 'creator_profiles_payoutProviderRef_key',
        columns: ['payoutProviderRef'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'creator_profiles',
        index: 'creator_profiles_userId_key',
        columns: ['userId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'highlights',
        index: 'highlights_userId_publicationId_createdAt_idx',
        columns: ['userId', 'publicationId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'languages',
        index: 'languages_name_key',
        columns: ['name'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'library_entries',
        index: 'library_entries_userId_addedAt_idx',
        columns: ['userId', 'addedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'library_entries',
        index: 'library_entries_userId_publicationId_key',
        columns: ['userId', 'publicationId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'media_assets',
        index: 'media_assets_providerAssetId_key',
        columns: ['providerAssetId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'media_assets',
        index: 'media_assets_publicationId_role_idx',
        columns: ['publicationId', 'role'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'moderation_reports',
        index: 'moderation_reports_status_createdAt_idx',
        columns: ['status', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'notifications',
        index: 'notifications_recipientId_readAt_createdAt_idx',
        columns: ['recipientId', 'readAt', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'organization_members',
        index: 'organization_members_userId_joinedAt_idx',
        columns: ['userId', 'joinedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'organizations',
        index: 'organizations_slug_key',
        columns: ['slug'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'payment_records',
        index: 'payment_records_providerPaymentRef_key',
        columns: ['providerPaymentRef'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'payment_records',
        index: 'payment_records_provider_status_idx',
        columns: ['provider', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'payment_records',
        index: 'payment_records_purchaseId_key',
        columns: ['purchaseId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'playlist_follows',
        index: 'playlist_follows_playlistId_createdAt_idx',
        columns: ['playlistId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'playlist_items',
        index: 'playlist_items_playlistId_position_key',
        columns: ['playlistId', 'position'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'playlist_items',
        index: 'playlist_items_publicationId_idx',
        columns: ['publicationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'publication_authors',
        index: 'publication_authors_authorId_publicationId_idx',
        columns: ['authorId', 'publicationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'publication_categories',
        index: 'publication_categories_categoryId_publicationId_idx',
        columns: ['categoryId', 'publicationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'publication_chapters',
        index: 'publication_chapters_publicationId_createdAt_idx',
        columns: ['publicationId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'publication_chapters',
        index: 'publication_chapters_publicationId_position_key',
        columns: ['publicationId', 'position'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'publication_reviews',
        index: 'publication_reviews_publicationId_createdAt_idx',
        columns: ['publicationId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'publication_reviews',
        index: 'publication_reviews_userId_publicationId_key',
        columns: ['userId', 'publicationId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'publication_tags',
        index: 'publication_tags_tagId_publicationId_idx',
        columns: ['tagId', 'publicationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'publications',
        index: 'publications_isbn_key',
        columns: ['isbn'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'publications',
        index: 'publications_languageCode_status_idx',
        columns: ['languageCode', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'publications',
        index: 'publications_slug_key',
        columns: ['slug'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'publications',
        index: 'publications_status_publishedAt_idx',
        columns: ['status', 'publishedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'publications',
        index: 'publications_title_idx',
        columns: ['title'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'publications',
        index: 'publications_type_status_createdAt_idx',
        columns: ['type', 'status', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchases',
        index: 'purchases_publicationId_status_idx',
        columns: ['publicationId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchases',
        index: 'purchases_userId_createdAt_idx',
        columns: ['userId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'reading_activities',
        index: 'reading_activities_publicationId_createdAt_idx',
        columns: ['publicationId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'reading_activities',
        index: 'reading_activities_userId_createdAt_idx',
        columns: ['userId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'reading_activities',
        index: 'reading_activities_visibility_createdAt_idx',
        columns: ['visibility', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'reading_playlists',
        index: 'reading_playlists_ownerId_createdAt_idx',
        columns: ['ownerId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'reading_playlists',
        index: 'reading_playlists_visibility_createdAt_idx',
        columns: ['visibility', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'reading_progress',
        index: 'reading_progress_userId_lastReadAt_idx',
        columns: ['userId', 'lastReadAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'reading_progress',
        index: 'reading_progress_userId_publicationId_key',
        columns: ['userId', 'publicationId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'review_comments',
        index: 'review_comments_reviewId_createdAt_idx',
        columns: ['reviewId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'review_comments',
        index: 'review_comments_userId_createdAt_idx',
        columns: ['userId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'review_reactions',
        index: 'review_reactions_reviewId_createdAt_idx',
        columns: ['reviewId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tags',
        index: 'tags_name_key',
        columns: ['name'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'tags',
        index: 'tags_slug_key',
        columns: ['slug'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_follows',
        index: 'user_follows_followingId_createdAt_idx',
        columns: ['followingId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_preferences',
        index: 'user_preferences_userId_key',
        columns: ['userId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_profiles',
        index: 'user_profiles_userId_key',
        columns: ['userId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'users',
        index: 'users_email_key',
        columns: ['email'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'users',
        index: 'users_status_createdAt_idx',
        columns: ['status', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'users',
        index: 'users_username_key',
        columns: ['username'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'audit_events',
        foreignKey: {
          name: 'audit_events_actorId_fkey',
          columns: ['actorId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'auth_sessions',
        foreignKey: {
          name: 'auth_sessions_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'author_follows',
        foreignKey: {
          name: 'author_follows_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'author_follows',
        foreignKey: {
          name: 'author_follows_authorId_fkey',
          columns: ['authorId'],
          references: { schema: 'public', table: 'authors', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'authors',
        foreignKey: {
          name: 'authors_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'book_club_members',
        foreignKey: {
          name: 'book_club_members_clubId_fkey',
          columns: ['clubId'],
          references: { schema: 'public', table: 'book_clubs', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'book_club_members',
        foreignKey: {
          name: 'book_club_members_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'book_clubs',
        foreignKey: {
          name: 'book_clubs_organizationId_fkey',
          columns: ['organizationId'],
          references: { schema: 'public', table: 'organizations', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'book_clubs',
        foreignKey: {
          name: 'book_clubs_ownerId_fkey',
          columns: ['ownerId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'bookmarks',
        foreignKey: {
          name: 'bookmarks_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'bookmarks',
        foreignKey: {
          name: 'bookmarks_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'bookmarks',
        foreignKey: {
          name: 'bookmarks_chapterId_fkey',
          columns: ['chapterId'],
          references: { schema: 'public', table: 'publication_chapters', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'categories',
        foreignKey: {
          name: 'categories_parentId_fkey',
          columns: ['parentId'],
          references: { schema: 'public', table: 'categories', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'comment_reactions',
        foreignKey: {
          name: 'comment_reactions_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'comment_reactions',
        foreignKey: {
          name: 'comment_reactions_commentId_fkey',
          columns: ['commentId'],
          references: { schema: 'public', table: 'review_comments', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'copyright_reports',
        foreignKey: {
          name: 'copyright_reports_reporterId_fkey',
          columns: ['reporterId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'copyright_reports',
        foreignKey: {
          name: 'copyright_reports_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'creator_drafts',
        foreignKey: {
          name: 'creator_drafts_creatorProfileId_fkey',
          columns: ['creatorProfileId'],
          references: { schema: 'public', table: 'creator_profiles', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'creator_drafts',
        foreignKey: {
          name: 'creator_drafts_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'creator_drafts',
        foreignKey: {
          name: 'creator_drafts_publishedPublicationId_fkey',
          columns: ['publishedPublicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'creator_profiles',
        foreignKey: {
          name: 'creator_profiles_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'creator_profiles',
        foreignKey: {
          name: 'creator_profiles_authorId_fkey',
          columns: ['authorId'],
          references: { schema: 'public', table: 'authors', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'highlights',
        foreignKey: {
          name: 'highlights_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'highlights',
        foreignKey: {
          name: 'highlights_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'highlights',
        foreignKey: {
          name: 'highlights_chapterId_fkey',
          columns: ['chapterId'],
          references: { schema: 'public', table: 'publication_chapters', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'library_entries',
        foreignKey: {
          name: 'library_entries_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'library_entries',
        foreignKey: {
          name: 'library_entries_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'media_assets',
        foreignKey: {
          name: 'media_assets_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'moderation_reports',
        foreignKey: {
          name: 'moderation_reports_reporterId_fkey',
          columns: ['reporterId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'moderation_reports',
        foreignKey: {
          name: 'moderation_reports_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'notifications',
        foreignKey: {
          name: 'notifications_recipientId_fkey',
          columns: ['recipientId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'notifications',
        foreignKey: {
          name: 'notifications_actorId_fkey',
          columns: ['actorId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'organization_members',
        foreignKey: {
          name: 'organization_members_organizationId_fkey',
          columns: ['organizationId'],
          references: { schema: 'public', table: 'organizations', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'organization_members',
        foreignKey: {
          name: 'organization_members_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'payment_records',
        foreignKey: {
          name: 'payment_records_purchaseId_fkey',
          columns: ['purchaseId'],
          references: { schema: 'public', table: 'purchases', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'playlist_follows',
        foreignKey: {
          name: 'playlist_follows_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'playlist_follows',
        foreignKey: {
          name: 'playlist_follows_playlistId_fkey',
          columns: ['playlistId'],
          references: { schema: 'public', table: 'reading_playlists', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'playlist_items',
        foreignKey: {
          name: 'playlist_items_playlistId_fkey',
          columns: ['playlistId'],
          references: { schema: 'public', table: 'reading_playlists', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'playlist_items',
        foreignKey: {
          name: 'playlist_items_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'publication_authors',
        foreignKey: {
          name: 'publication_authors_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'publication_authors',
        foreignKey: {
          name: 'publication_authors_authorId_fkey',
          columns: ['authorId'],
          references: { schema: 'public', table: 'authors', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'publication_categories',
        foreignKey: {
          name: 'publication_categories_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'publication_categories',
        foreignKey: {
          name: 'publication_categories_categoryId_fkey',
          columns: ['categoryId'],
          references: { schema: 'public', table: 'categories', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'publication_chapters',
        foreignKey: {
          name: 'publication_chapters_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'publication_reviews',
        foreignKey: {
          name: 'publication_reviews_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'publication_reviews',
        foreignKey: {
          name: 'publication_reviews_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'publication_tags',
        foreignKey: {
          name: 'publication_tags_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'publication_tags',
        foreignKey: {
          name: 'publication_tags_tagId_fkey',
          columns: ['tagId'],
          references: { schema: 'public', table: 'tags', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'publications',
        foreignKey: {
          name: 'publications_languageCode_fkey',
          columns: ['languageCode'],
          references: { schema: 'public', table: 'languages', columns: ['code'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchases',
        foreignKey: {
          name: 'purchases_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchases',
        foreignKey: {
          name: 'purchases_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'reading_activities',
        foreignKey: {
          name: 'reading_activities_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'reading_activities',
        foreignKey: {
          name: 'reading_activities_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'reading_playlists',
        foreignKey: {
          name: 'reading_playlists_ownerId_fkey',
          columns: ['ownerId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'reading_progress',
        foreignKey: {
          name: 'reading_progress_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'reading_progress',
        foreignKey: {
          name: 'reading_progress_publicationId_fkey',
          columns: ['publicationId'],
          references: { schema: 'public', table: 'publications', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'reading_progress',
        foreignKey: {
          name: 'reading_progress_currentChapterId_fkey',
          columns: ['currentChapterId'],
          references: { schema: 'public', table: 'publication_chapters', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'review_comments',
        foreignKey: {
          name: 'review_comments_reviewId_fkey',
          columns: ['reviewId'],
          references: { schema: 'public', table: 'publication_reviews', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'review_comments',
        foreignKey: {
          name: 'review_comments_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'review_reactions',
        foreignKey: {
          name: 'review_reactions_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'review_reactions',
        foreignKey: {
          name: 'review_reactions_reviewId_fkey',
          columns: ['reviewId'],
          references: { schema: 'public', table: 'publication_reviews', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_follows',
        foreignKey: {
          name: 'user_follows_followerId_fkey',
          columns: ['followerId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_follows',
        foreignKey: {
          name: 'user_follows_followingId_fkey',
          columns: ['followingId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_preferences',
        foreignKey: {
          name: 'user_preferences_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_profiles',
        foreignKey: {
          name: 'user_profiles_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
