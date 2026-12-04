/**
 * Local stand-in for the retired `@prisma/client` runtime exports.
 * Prisma 8 keeps enums as native value sets; the app's existing code and
 * tests import the enum values by name, so this module provides them.
 */

const values = (...names) => Object.fromEntries(names.map((n) => [n, n]));

export const UserStatus = values('ACTIVE', 'SUSPENDED', 'DELETED');
export const Visibility = values('PUBLIC', 'FOLLOWERS', 'PRIVATE');
export const PublicationType = values('BOOK', 'ARTICLE', 'RESEARCH', 'SERIAL');
export const PublicationStatus = values('DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED', 'REMOVED');
export const AuthorRole = values('AUTHOR', 'EDITOR', 'TRANSLATOR', 'ILLUSTRATOR');
export const MediaRole = values('COVER', 'THUMBNAIL', 'AUDIO', 'ATTACHMENT');
export const PlaylistVisibility = values('PUBLIC', 'UNLISTED', 'PRIVATE');
export const ActivityType = values('STARTED_READING', 'FINISHED_READING', 'REVIEWED', 'CREATED_PLAYLIST', 'ADDED_TO_LIBRARY');
export const OrganizationRole = values('OWNER', 'ADMIN', 'EDITOR', 'MEMBER');
export const ClubRole = values('HOST', 'MODERATOR', 'MEMBER');
export const NotificationType = values('FOLLOW', 'PLAYLIST_FOLLOW', 'REVIEW_REACTION', 'CLUB_INVITATION', 'SYSTEM');
export const DraftStatus = values('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PUBLISHED');
export const PurchaseStatus = values('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED', 'CANCELLED');
export const ReportStatus = values('OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED');
export const ReportReason = values('COPYRIGHT', 'HARASSMENT', 'SPAM', 'INAPPROPRIATE', 'OTHER');
export const ReactionType = values('LIKE', 'HELPFUL');

export namespace Prisma {
  export type LibraryEntryWhereInput = any;
  export type ReadingPlaylistWhereInput = any;
  export type PublicationWhereInput = any;
  export type ReadingProgressWhereInput = any;
  export type PublicationInclude = any;
}
