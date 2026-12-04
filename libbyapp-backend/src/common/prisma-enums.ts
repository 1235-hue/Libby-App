export const PublicationType = {
  BOOK: 'BOOK',
  ARTICLE: 'ARTICLE',
  RESEARCH: 'RESEARCH',
  SERIAL: 'SERIAL',
} as const;
export type PublicationType = (typeof PublicationType)[keyof typeof PublicationType];

export const PublicationStatus = {
  DRAFT: 'DRAFT',
  IN_REVIEW: 'IN_REVIEW',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
  REMOVED: 'REMOVED',
} as const;
export type PublicationStatus = (typeof PublicationStatus)[keyof typeof PublicationStatus];

export const UserStatus = {
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DELETED: 'DELETED',
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const PlaylistVisibility = {
  PUBLIC: 'PUBLIC',
  UNLISTED: 'UNLISTED',
  PRIVATE: 'PRIVATE',
} as const;
export type PlaylistVisibility =
  (typeof PlaylistVisibility)[keyof typeof PlaylistVisibility];

export const MediaRole = {
  COVER: 'COVER',
  THUMBNAIL: 'THUMBNAIL',
  AUDIO: 'AUDIO',
  ATTACHMENT: 'ATTACHMENT',
} as const;
export type MediaRole = (typeof MediaRole)[keyof typeof MediaRole];

export const AuthorRole = {
  AUTHOR: 'AUTHOR',
  EDITOR: 'EDITOR',
  TRANSLATOR: 'TRANSLATOR',
  ILLUSTRATOR: 'ILLUSTRATOR',
} as const;
export type AuthorRole = (typeof AuthorRole)[keyof typeof AuthorRole];
