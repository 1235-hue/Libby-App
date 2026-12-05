/**
 * Enum value sets for the LibbyApp data contract (prisma/schema.prisma).
 * The stored values are the member names, exactly as Prisma ORM 6 wrote them.
 */
export const UserStatus = {
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DELETED: 'DELETED',
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const Visibility = {
  PUBLIC: 'PUBLIC',
  FOLLOWERS: 'FOLLOWERS',
  PRIVATE: 'PRIVATE',
} as const;
export type Visibility = (typeof Visibility)[keyof typeof Visibility];

export const PublicationType = {
  BOOK: 'BOOK',
  ARTICLE: 'ARTICLE',
  RESEARCH: 'RESEARCH',
  SERIAL: 'SERIAL',
} as const;
export type PublicationType =
  (typeof PublicationType)[keyof typeof PublicationType];

export const PublicationStatus = {
  DRAFT: 'DRAFT',
  IN_REVIEW: 'IN_REVIEW',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
  REMOVED: 'REMOVED',
} as const;
export type PublicationStatus =
  (typeof PublicationStatus)[keyof typeof PublicationStatus];

export const AuthorRole = {
  AUTHOR: 'AUTHOR',
  EDITOR: 'EDITOR',
  TRANSLATOR: 'TRANSLATOR',
  ILLUSTRATOR: 'ILLUSTRATOR',
} as const;
export type AuthorRole = (typeof AuthorRole)[keyof typeof AuthorRole];

export const MediaRole = {
  COVER: 'COVER',
  THUMBNAIL: 'THUMBNAIL',
  AUDIO: 'AUDIO',
  ATTACHMENT: 'ATTACHMENT',
} as const;
export type MediaRole = (typeof MediaRole)[keyof typeof MediaRole];

export const PlaylistVisibility = {
  PUBLIC: 'PUBLIC',
  UNLISTED: 'UNLISTED',
  PRIVATE: 'PRIVATE',
} as const;
export type PlaylistVisibility =
  (typeof PlaylistVisibility)[keyof typeof PlaylistVisibility];

export const ActivityType = {
  STARTED_READING: 'STARTED_READING',
  FINISHED_READING: 'FINISHED_READING',
  REVIEWED: 'REVIEWED',
  CREATED_PLAYLIST: 'CREATED_PLAYLIST',
  ADDED_TO_LIBRARY: 'ADDED_TO_LIBRARY',
} as const;
export type ActivityType = (typeof ActivityType)[keyof typeof ActivityType];
