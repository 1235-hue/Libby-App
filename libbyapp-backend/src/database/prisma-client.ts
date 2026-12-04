/* eslint-disable @typescript-eslint/no-explicit-any */
// Prisma 6-shaped enums and types the app and its tests import. The real
// client now comes from the Composer service declaration (see prisma-facade.ts).
export const UserStatus = { ACTIVE: 'ACTIVE', SUSPENDED: 'SUSPENDED', DELETED: 'DELETED' } as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];
export const Visibility = { PUBLIC: 'PUBLIC', FOLLOWERS: 'FOLLOWERS', PRIVATE: 'PRIVATE' } as const;
export type Visibility = (typeof Visibility)[keyof typeof Visibility];
export const PublicationType = { BOOK: 'BOOK', ARTICLE: 'ARTICLE', RESEARCH: 'RESEARCH', SERIAL: 'SERIAL' } as const;
export type PublicationType = (typeof PublicationType)[keyof typeof PublicationType];
export const PublicationStatus = { DRAFT: 'DRAFT', IN_REVIEW: 'IN_REVIEW', PUBLISHED: 'PUBLISHED', ARCHIVED: 'ARCHIVED', REMOVED: 'REMOVED' } as const;
export type PublicationStatus = (typeof PublicationStatus)[keyof typeof PublicationStatus];
export const AuthorRole = { AUTHOR: 'AUTHOR', EDITOR: 'EDITOR', TRANSLATOR: 'TRANSLATOR', ILLUSTRATOR: 'ILLUSTRATOR' } as const;
export type AuthorRole = (typeof AuthorRole)[keyof typeof AuthorRole];
export const MediaRole = { COVER: 'COVER', THUMBNAIL: 'THUMBNAIL', AUDIO: 'AUDIO', ATTACHMENT: 'ATTACHMENT' } as const;
export type MediaRole = (typeof MediaRole)[keyof typeof MediaRole];
export const PlaylistVisibility = { PUBLIC: 'PUBLIC', UNLISTED: 'UNLISTED', PRIVATE: 'PRIVATE' } as const;
export type PlaylistVisibility = (typeof PlaylistVisibility)[keyof typeof PlaylistVisibility];
export const ActivityType = { STARTED_READING: 'STARTED_READING', FINISHED_READING: 'FINISHED_READING', REVIEWED: 'REVIEWED', CREATED_PLAYLIST: 'CREATED_PLAYLIST', ADDED_TO_LIBRARY: 'ADDED_TO_LIBRARY' } as const;
export type ActivityType = (typeof ActivityType)[keyof typeof ActivityType];
export const OrganizationRole = { OWNER: 'OWNER', ADMIN: 'ADMIN', EDITOR: 'EDITOR', MEMBER: 'MEMBER' } as const;
export type OrganizationRole = (typeof OrganizationRole)[keyof typeof OrganizationRole];
export const ClubRole = { HOST: 'HOST', MODERATOR: 'MODERATOR', MEMBER: 'MEMBER' } as const;
export type ClubRole = (typeof ClubRole)[keyof typeof ClubRole];
export const NotificationType = { FOLLOW: 'FOLLOW', PLAYLIST_FOLLOW: 'PLAYLIST_FOLLOW', REVIEW_REACTION: 'REVIEW_REACTION', CLUB_INVITATION: 'CLUB_INVITATION', SYSTEM: 'SYSTEM' } as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];
export const DraftStatus = { DRAFT: 'DRAFT', SUBMITTED: 'SUBMITTED', APPROVED: 'APPROVED', REJECTED: 'REJECTED', PUBLISHED: 'PUBLISHED' } as const;
export type DraftStatus = (typeof DraftStatus)[keyof typeof DraftStatus];
export const PurchaseStatus = { PENDING: 'PENDING', COMPLETED: 'COMPLETED', FAILED: 'FAILED', REFUNDED: 'REFUNDED', CANCELLED: 'CANCELLED' } as const;
export type PurchaseStatus = (typeof PurchaseStatus)[keyof typeof PurchaseStatus];
export const ReportStatus = { OPEN: 'OPEN', IN_REVIEW: 'IN_REVIEW', RESOLVED: 'RESOLVED', DISMISSED: 'DISMISSED' } as const;
export type ReportStatus = (typeof ReportStatus)[keyof typeof ReportStatus];
export const ReportReason = { COPYRIGHT: 'COPYRIGHT', HARASSMENT: 'HARASSMENT', SPAM: 'SPAM', INAPPROPRIATE: 'INAPPROPRIATE', OTHER: 'OTHER' } as const;
export type ReportReason = (typeof ReportReason)[keyof typeof ReportReason];
export const ReactionType = { LIKE: 'LIKE', HELPFUL: 'HELPFUL' } as const;
export type ReactionType = (typeof ReactionType)[keyof typeof ReactionType];

export namespace Prisma {
  // Type-only placeholders for the Prisma 6 filter/input types the services annotate with.
  export type PublicationWhereInput = any;
  export type PublicationInclude = any;
  export type ReadingPlaylistWhereInput = any;
  export type ReadingProgressWhereInput = any;
  export type LibraryEntryWhereInput = any;
}

// Stub kept only so local scripts type check; the runtime client is the
// Prisma 8 client from the service declaration.
export class PrismaClient {
  [key: string]: any;
  async $disconnect(): Promise<void> {}
}
