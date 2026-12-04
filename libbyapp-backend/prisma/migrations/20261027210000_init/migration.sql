CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');
CREATE TYPE "Visibility" AS ENUM ('PUBLIC', 'FOLLOWERS', 'PRIVATE');
CREATE TYPE "PublicationType" AS ENUM ('BOOK', 'ARTICLE', 'RESEARCH', 'SERIAL');
CREATE TYPE "PublicationStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED', 'REMOVED');
CREATE TYPE "AuthorRole" AS ENUM ('AUTHOR', 'EDITOR', 'TRANSLATOR', 'ILLUSTRATOR');
CREATE TYPE "MediaRole" AS ENUM ('COVER', 'THUMBNAIL', 'AUDIO', 'ATTACHMENT');
CREATE TYPE "PlaylistVisibility" AS ENUM ('PUBLIC', 'UNLISTED', 'PRIVATE');
CREATE TYPE "ActivityType" AS ENUM ('STARTED_READING', 'FINISHED_READING', 'REVIEWED', 'CREATED_PLAYLIST', 'ADDED_TO_LIBRARY');
CREATE TYPE "OrganizationRole" AS ENUM ('OWNER', 'ADMIN', 'EDITOR', 'MEMBER');
CREATE TYPE "ClubRole" AS ENUM ('HOST', 'MODERATOR', 'MEMBER');
CREATE TYPE "NotificationType" AS ENUM ('FOLLOW', 'PLAYLIST_FOLLOW', 'REVIEW_REACTION', 'CLUB_INVITATION', 'SYSTEM');
CREATE TYPE "DraftStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PUBLISHED');
CREATE TYPE "PurchaseStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED', 'CANCELLED');
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED');
CREATE TYPE "ReportReason" AS ENUM ('COPYRIGHT', 'HARASSMENT', 'SPAM', 'INAPPROPRIATE', 'OTHER');
CREATE TYPE "ReactionType" AS ENUM ('LIKE', 'HELPFUL');

CREATE TABLE "users" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "email" VARCHAR(320) NOT NULL, "username" VARCHAR(32) NOT NULL,
  "passwordHash" VARCHAR(255) NOT NULL, "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "user_profiles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "displayName" VARCHAR(100) NOT NULL,
  "bio" VARCHAR(1000), "avatarUrl" VARCHAR(2048), "countryCode" CHAR(2), "websiteUrl" VARCHAR(2048),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "user_preferences" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "languageCode" VARCHAR(16) NOT NULL DEFAULT 'en',
  "profileVisibility" "Visibility" NOT NULL DEFAULT 'PUBLIC', "activityVisibility" "Visibility" NOT NULL DEFAULT 'FOLLOWERS',
  "emailNotifications" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "auth_sessions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "refreshTokenHash" VARCHAR(255) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL, "revokedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "authors" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID, "name" VARCHAR(200) NOT NULL, "slug" VARCHAR(220) NOT NULL,
  "bio" VARCHAR(5000), "countryCode" CHAR(2), "websiteUrl" VARCHAR(2048),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "authors_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "creator_profiles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "authorId" UUID, "displayName" VARCHAR(200) NOT NULL,
  "biography" VARCHAR(5000), "verifiedAt" TIMESTAMP(3), "payoutProviderRef" VARCHAR(255),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "creator_profiles_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "languages" ("code" VARCHAR(16) NOT NULL, "name" VARCHAR(100) NOT NULL, CONSTRAINT "languages_pkey" PRIMARY KEY ("code"));
CREATE TABLE "publications" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "slug" VARCHAR(240) NOT NULL, "title" VARCHAR(300) NOT NULL,
  "subtitle" VARCHAR(500), "description" VARCHAR(10000), "type" "PublicationType" NOT NULL,
  "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT', "languageCode" VARCHAR(16) NOT NULL, "publishedAt" TIMESTAMP(3),
  "pageCount" INTEGER, "estimatedMinutes" INTEGER, "isbn" VARCHAR(17), "priceMinor" INTEGER, "currency" CHAR(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "publications_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "publication_authors" (
  "publicationId" UUID NOT NULL, "authorId" UUID NOT NULL, "role" "AuthorRole" NOT NULL DEFAULT 'AUTHOR',
  "position" INTEGER NOT NULL DEFAULT 0, CONSTRAINT "publication_authors_pkey" PRIMARY KEY ("publicationId", "authorId", "role")
);
CREATE TABLE "publication_chapters" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "publicationId" UUID NOT NULL, "title" VARCHAR(300) NOT NULL,
  "position" INTEGER NOT NULL, "body" TEXT, "wordCount" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "publication_chapters_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "categories" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "name" VARCHAR(100) NOT NULL, "slug" VARCHAR(120) NOT NULL, "parentId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "tags" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "name" VARCHAR(100) NOT NULL, "slug" VARCHAR(120) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "publication_categories" (
  "publicationId" UUID NOT NULL, "categoryId" UUID NOT NULL,
  CONSTRAINT "publication_categories_pkey" PRIMARY KEY ("publicationId", "categoryId")
);
CREATE TABLE "publication_tags" (
  "publicationId" UUID NOT NULL, "tagId" UUID NOT NULL,
  CONSTRAINT "publication_tags_pkey" PRIMARY KEY ("publicationId", "tagId")
);
CREATE TABLE "media_assets" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "publicationId" UUID, "role" "MediaRole" NOT NULL,
  "url" VARCHAR(2048) NOT NULL, "provider" VARCHAR(50), "providerAssetId" VARCHAR(255), "mimeType" VARCHAR(100),
  "width" INTEGER, "height" INTEGER, "sizeBytes" BIGINT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "reading_playlists" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "ownerId" UUID NOT NULL, "name" VARCHAR(160) NOT NULL,
  "description" VARCHAR(2000), "visibility" "PlaylistVisibility" NOT NULL DEFAULT 'PUBLIC',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "reading_playlists_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "playlist_items" (
  "playlistId" UUID NOT NULL, "publicationId" UUID NOT NULL, "position" INTEGER NOT NULL,
  "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "playlist_items_pkey" PRIMARY KEY ("playlistId", "publicationId")
);
CREATE TABLE "playlist_follows" (
  "userId" UUID NOT NULL, "playlistId" UUID NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "playlist_follows_pkey" PRIMARY KEY ("userId", "playlistId")
);
CREATE TABLE "library_entries" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "publicationId" UUID NOT NULL,
  "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "library_entries_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "reading_progress" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "publicationId" UUID NOT NULL, "currentChapterId" UUID,
  "currentPage" INTEGER, "percentComplete" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "lastReadAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "reading_progress_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "bookmarks" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "publicationId" UUID NOT NULL, "chapterId" UUID,
  "locator" VARCHAR(500), "label" VARCHAR(200), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "highlights" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "publicationId" UUID NOT NULL, "chapterId" UUID,
  "text" VARCHAR(5000) NOT NULL, "locator" VARCHAR(500), "privateNote" VARCHAR(5000),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "highlights_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "user_follows" (
  "followerId" UUID NOT NULL, "followingId" UUID NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_follows_pkey" PRIMARY KEY ("followerId", "followingId")
);
CREATE TABLE "author_follows" (
  "userId" UUID NOT NULL, "authorId" UUID NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "author_follows_pkey" PRIMARY KEY ("userId", "authorId")
);
CREATE TABLE "publication_reviews" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "publicationId" UUID NOT NULL,
  "rating" INTEGER NOT NULL, "body" VARCHAR(5000), "visibility" "Visibility" NOT NULL DEFAULT 'PUBLIC',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "publication_reviews_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "review_comments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "reviewId" UUID NOT NULL, "userId" UUID NOT NULL, "body" VARCHAR(3000) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "review_comments_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "review_reactions" (
  "userId" UUID NOT NULL, "reviewId" UUID NOT NULL, "type" "ReactionType" NOT NULL DEFAULT 'LIKE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "review_reactions_pkey" PRIMARY KEY ("userId", "reviewId")
);
CREATE TABLE "comment_reactions" (
  "userId" UUID NOT NULL, "commentId" UUID NOT NULL, "type" "ReactionType" NOT NULL DEFAULT 'LIKE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "comment_reactions_pkey" PRIMARY KEY ("userId", "commentId")
);
CREATE TABLE "reading_activities" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "publicationId" UUID, "type" "ActivityType" NOT NULL,
  "visibility" "Visibility" NOT NULL DEFAULT 'FOLLOWERS', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "reading_activities_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "organizations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "name" VARCHAR(200) NOT NULL, "slug" VARCHAR(220) NOT NULL,
  "description" VARCHAR(3000), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "organization_members" (
  "organizationId" UUID NOT NULL, "userId" UUID NOT NULL, "role" "OrganizationRole" NOT NULL DEFAULT 'MEMBER',
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organization_members_pkey" PRIMARY KEY ("organizationId", "userId")
);
CREATE TABLE "book_clubs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "organizationId" UUID, "ownerId" UUID NOT NULL, "name" VARCHAR(160) NOT NULL,
  "description" VARCHAR(3000), "visibility" "Visibility" NOT NULL DEFAULT 'PUBLIC',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "book_clubs_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "book_club_members" (
  "clubId" UUID NOT NULL, "userId" UUID NOT NULL, "role" "ClubRole" NOT NULL DEFAULT 'MEMBER',
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "book_club_members_pkey" PRIMARY KEY ("clubId", "userId")
);
CREATE TABLE "notifications" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "recipientId" UUID NOT NULL, "actorId" UUID, "type" "NotificationType" NOT NULL,
  "payload" JSONB NOT NULL DEFAULT '{}', "readAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "creator_drafts" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "creatorProfileId" UUID NOT NULL, "userId" UUID NOT NULL,
  "publishedPublicationId" UUID, "title" VARCHAR(300) NOT NULL, "metadata" JSONB NOT NULL DEFAULT '{}', "body" TEXT,
  "status" "DraftStatus" NOT NULL DEFAULT 'DRAFT', "submittedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "creator_drafts_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "purchases" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID NOT NULL, "publicationId" UUID NOT NULL,
  "status" "PurchaseStatus" NOT NULL DEFAULT 'PENDING', "amountMinor" INTEGER NOT NULL, "currency" CHAR(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "purchases_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "payment_records" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "purchaseId" UUID NOT NULL, "provider" VARCHAR(50) NOT NULL,
  "providerPaymentRef" VARCHAR(255), "status" VARCHAR(50) NOT NULL, "amountMinor" INTEGER NOT NULL, "currency" CHAR(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "payment_records_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "moderation_reports" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "reporterId" UUID NOT NULL, "publicationId" UUID,
  "reason" "ReportReason" NOT NULL, "details" VARCHAR(5000), "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "resolvedAt" TIMESTAMP(3),
  CONSTRAINT "moderation_reports_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "copyright_reports" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "reporterId" UUID NOT NULL, "publicationId" UUID,
  "claimantName" VARCHAR(200) NOT NULL, "claimantEmail" VARCHAR(320) NOT NULL, "workDescription" VARCHAR(3000) NOT NULL,
  "evidenceUrl" VARCHAR(2048), "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "resolvedAt" TIMESTAMP(3),
  CONSTRAINT "copyright_reports_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "audit_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "actorId" UUID, "action" VARCHAR(120) NOT NULL, "entityType" VARCHAR(100) NOT NULL,
  "entityId" VARCHAR(100), "metadata" JSONB NOT NULL DEFAULT '{}', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE INDEX "users_status_createdAt_idx" ON "users"("status", "createdAt");
CREATE UNIQUE INDEX "user_profiles_userId_key" ON "user_profiles"("userId");
CREATE UNIQUE INDEX "user_preferences_userId_key" ON "user_preferences"("userId");
CREATE UNIQUE INDEX "auth_sessions_refreshTokenHash_key" ON "auth_sessions"("refreshTokenHash");
CREATE INDEX "auth_sessions_userId_expiresAt_idx" ON "auth_sessions"("userId", "expiresAt");
CREATE INDEX "auth_sessions_expiresAt_idx" ON "auth_sessions"("expiresAt");
CREATE UNIQUE INDEX "authors_userId_key" ON "authors"("userId");
CREATE UNIQUE INDEX "authors_slug_key" ON "authors"("slug");
CREATE INDEX "authors_name_idx" ON "authors"("name");
CREATE UNIQUE INDEX "creator_profiles_userId_key" ON "creator_profiles"("userId");
CREATE UNIQUE INDEX "creator_profiles_authorId_key" ON "creator_profiles"("authorId");
CREATE UNIQUE INDEX "creator_profiles_payoutProviderRef_key" ON "creator_profiles"("payoutProviderRef");
CREATE UNIQUE INDEX "languages_name_key" ON "languages"("name");
CREATE UNIQUE INDEX "publications_slug_key" ON "publications"("slug");
CREATE UNIQUE INDEX "publications_isbn_key" ON "publications"("isbn");
CREATE INDEX "publications_status_publishedAt_idx" ON "publications"("status", "publishedAt");
CREATE INDEX "publications_type_status_createdAt_idx" ON "publications"("type", "status", "createdAt");
CREATE INDEX "publications_languageCode_status_idx" ON "publications"("languageCode", "status");
CREATE INDEX "publications_title_idx" ON "publications"("title");
CREATE INDEX "publication_authors_authorId_publicationId_idx" ON "publication_authors"("authorId", "publicationId");
CREATE UNIQUE INDEX "publication_chapters_publicationId_position_key" ON "publication_chapters"("publicationId", "position");
CREATE INDEX "publication_chapters_publicationId_createdAt_idx" ON "publication_chapters"("publicationId", "createdAt");
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");
CREATE INDEX "categories_parentId_idx" ON "categories"("parentId");
CREATE UNIQUE INDEX "tags_name_key" ON "tags"("name");
CREATE UNIQUE INDEX "tags_slug_key" ON "tags"("slug");
CREATE INDEX "publication_categories_categoryId_publicationId_idx" ON "publication_categories"("categoryId", "publicationId");
CREATE INDEX "publication_tags_tagId_publicationId_idx" ON "publication_tags"("tagId", "publicationId");
CREATE UNIQUE INDEX "media_assets_providerAssetId_key" ON "media_assets"("providerAssetId");
CREATE INDEX "media_assets_publicationId_role_idx" ON "media_assets"("publicationId", "role");
CREATE INDEX "reading_playlists_ownerId_createdAt_idx" ON "reading_playlists"("ownerId", "createdAt");
CREATE INDEX "reading_playlists_visibility_createdAt_idx" ON "reading_playlists"("visibility", "createdAt");
CREATE UNIQUE INDEX "playlist_items_playlistId_position_key" ON "playlist_items"("playlistId", "position");
CREATE INDEX "playlist_items_publicationId_idx" ON "playlist_items"("publicationId");
CREATE INDEX "playlist_follows_playlistId_createdAt_idx" ON "playlist_follows"("playlistId", "createdAt");
CREATE UNIQUE INDEX "library_entries_userId_publicationId_key" ON "library_entries"("userId", "publicationId");
CREATE INDEX "library_entries_userId_addedAt_idx" ON "library_entries"("userId", "addedAt");
CREATE UNIQUE INDEX "reading_progress_userId_publicationId_key" ON "reading_progress"("userId", "publicationId");
CREATE INDEX "reading_progress_userId_lastReadAt_idx" ON "reading_progress"("userId", "lastReadAt");
CREATE INDEX "bookmarks_userId_publicationId_createdAt_idx" ON "bookmarks"("userId", "publicationId", "createdAt");
CREATE INDEX "highlights_userId_publicationId_createdAt_idx" ON "highlights"("userId", "publicationId", "createdAt");
CREATE INDEX "user_follows_followingId_createdAt_idx" ON "user_follows"("followingId", "createdAt");
CREATE INDEX "author_follows_authorId_createdAt_idx" ON "author_follows"("authorId", "createdAt");
CREATE UNIQUE INDEX "publication_reviews_userId_publicationId_key" ON "publication_reviews"("userId", "publicationId");
CREATE INDEX "publication_reviews_publicationId_createdAt_idx" ON "publication_reviews"("publicationId", "createdAt");
CREATE INDEX "review_comments_reviewId_createdAt_idx" ON "review_comments"("reviewId", "createdAt");
CREATE INDEX "review_comments_userId_createdAt_idx" ON "review_comments"("userId", "createdAt");
CREATE INDEX "review_reactions_reviewId_createdAt_idx" ON "review_reactions"("reviewId", "createdAt");
CREATE INDEX "comment_reactions_commentId_createdAt_idx" ON "comment_reactions"("commentId", "createdAt");
CREATE INDEX "reading_activities_userId_createdAt_idx" ON "reading_activities"("userId", "createdAt");
CREATE INDEX "reading_activities_publicationId_createdAt_idx" ON "reading_activities"("publicationId", "createdAt");
CREATE INDEX "reading_activities_visibility_createdAt_idx" ON "reading_activities"("visibility", "createdAt");
CREATE UNIQUE INDEX "organizations_slug_key" ON "organizations"("slug");
CREATE INDEX "organization_members_userId_joinedAt_idx" ON "organization_members"("userId", "joinedAt");
CREATE INDEX "book_clubs_visibility_createdAt_idx" ON "book_clubs"("visibility", "createdAt");
CREATE INDEX "book_clubs_organizationId_createdAt_idx" ON "book_clubs"("organizationId", "createdAt");
CREATE INDEX "book_club_members_userId_joinedAt_idx" ON "book_club_members"("userId", "joinedAt");
CREATE INDEX "notifications_recipientId_readAt_createdAt_idx" ON "notifications"("recipientId", "readAt", "createdAt");
CREATE UNIQUE INDEX "creator_drafts_publishedPublicationId_key" ON "creator_drafts"("publishedPublicationId");
CREATE INDEX "creator_drafts_creatorProfileId_status_updatedAt_idx" ON "creator_drafts"("creatorProfileId", "status", "updatedAt");
CREATE INDEX "creator_drafts_userId_updatedAt_idx" ON "creator_drafts"("userId", "updatedAt");
CREATE INDEX "purchases_userId_createdAt_idx" ON "purchases"("userId", "createdAt");
CREATE INDEX "purchases_publicationId_status_idx" ON "purchases"("publicationId", "status");
CREATE UNIQUE INDEX "payment_records_purchaseId_key" ON "payment_records"("purchaseId");
CREATE UNIQUE INDEX "payment_records_providerPaymentRef_key" ON "payment_records"("providerPaymentRef");
CREATE INDEX "payment_records_provider_status_idx" ON "payment_records"("provider", "status");
CREATE INDEX "moderation_reports_status_createdAt_idx" ON "moderation_reports"("status", "createdAt");
CREATE INDEX "copyright_reports_status_createdAt_idx" ON "copyright_reports"("status", "createdAt");
CREATE INDEX "audit_events_actorId_createdAt_idx" ON "audit_events"("actorId", "createdAt");
CREATE INDEX "audit_events_entityType_entityId_createdAt_idx" ON "audit_events"("entityType", "entityId", "createdAt");

ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "authors" ADD CONSTRAINT "authors_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "authors"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "publications" ADD CONSTRAINT "publications_languageCode_fkey" FOREIGN KEY ("languageCode") REFERENCES "languages"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "publication_authors" ADD CONSTRAINT "publication_authors_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "publication_authors" ADD CONSTRAINT "publication_authors_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "authors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "publication_chapters" ADD CONSTRAINT "publication_chapters_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "categories" ADD CONSTRAINT "categories_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "publication_categories" ADD CONSTRAINT "publication_categories_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "publication_categories" ADD CONSTRAINT "publication_categories_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "publication_tags" ADD CONSTRAINT "publication_tags_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "publication_tags" ADD CONSTRAINT "publication_tags_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reading_playlists" ADD CONSTRAINT "reading_playlists_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "playlist_items" ADD CONSTRAINT "playlist_items_playlistId_fkey" FOREIGN KEY ("playlistId") REFERENCES "reading_playlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "playlist_items" ADD CONSTRAINT "playlist_items_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "playlist_follows" ADD CONSTRAINT "playlist_follows_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "playlist_follows" ADD CONSTRAINT "playlist_follows_playlistId_fkey" FOREIGN KEY ("playlistId") REFERENCES "reading_playlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "library_entries" ADD CONSTRAINT "library_entries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "library_entries" ADD CONSTRAINT "library_entries_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_currentChapterId_fkey" FOREIGN KEY ("currentChapterId") REFERENCES "publication_chapters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "publication_chapters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "publication_chapters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "user_follows" ADD CONSTRAINT "user_follows_followerId_fkey" FOREIGN KEY ("followerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_follows" ADD CONSTRAINT "user_follows_followingId_fkey" FOREIGN KEY ("followingId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "author_follows" ADD CONSTRAINT "author_follows_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "author_follows" ADD CONSTRAINT "author_follows_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "authors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "publication_reviews" ADD CONSTRAINT "publication_reviews_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "publication_reviews" ADD CONSTRAINT "publication_reviews_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "review_comments" ADD CONSTRAINT "review_comments_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "publication_reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "review_comments" ADD CONSTRAINT "review_comments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "review_reactions" ADD CONSTRAINT "review_reactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "review_reactions" ADD CONSTRAINT "review_reactions_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "publication_reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "comment_reactions" ADD CONSTRAINT "comment_reactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "comment_reactions" ADD CONSTRAINT "comment_reactions_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "review_comments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reading_activities" ADD CONSTRAINT "reading_activities_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reading_activities" ADD CONSTRAINT "reading_activities_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "book_clubs" ADD CONSTRAINT "book_clubs_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "book_clubs" ADD CONSTRAINT "book_clubs_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "book_club_members" ADD CONSTRAINT "book_club_members_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "book_clubs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "book_club_members" ADD CONSTRAINT "book_club_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "creator_drafts" ADD CONSTRAINT "creator_drafts_creatorProfileId_fkey" FOREIGN KEY ("creatorProfileId") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "creator_drafts" ADD CONSTRAINT "creator_drafts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "creator_drafts" ADD CONSTRAINT "creator_drafts_publishedPublicationId_fkey" FOREIGN KEY ("publishedPublicationId") REFERENCES "publications"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_records" ADD CONSTRAINT "payment_records_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "purchases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "moderation_reports" ADD CONSTRAINT "moderation_reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "moderation_reports" ADD CONSTRAINT "moderation_reports_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "copyright_reports" ADD CONSTRAINT "copyright_reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "copyright_reports" ADD CONSTRAINT "copyright_reports_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "publications"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
