import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from '../src/prisma/contract.js';
import contractJson from '../src/prisma/contract.json';
import * as argon2 from 'argon2';
import {
  ActivityType,
  AuthorRole,
  MediaRole,
  PlaylistVisibility,
  PublicationStatus,
  PublicationType,
  Visibility,
} from '../src/common/enums';

const db = postgres({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL']!,
});

/** Finds a row by its unique key, updates it when it exists, creates it otherwise. */
async function upsertBy<T>(
  find: () => Promise<T | null>,
  create: () => Promise<T>,
  update: (existing: T) => Promise<unknown>,
): Promise<T> {
  const existing = await find();
  if (existing) {
    await update(existing);
    return existing;
  }
  return create();
}

const demoUsers = [
  {
    email: 'amina.reader@example.test',
    username: 'amina_reads',
    displayName: 'Amina Okafor',
    countryCode: 'NG',
  },
  {
    email: 'luca.reader@example.test',
    username: 'luca_reads',
    displayName: 'Luca Moretti',
    countryCode: 'IT',
  },
  {
    email: 'mei.reader@example.test',
    username: 'mei_reads',
    displayName: 'Mei Tanaka',
    countryCode: 'JP',
  },
] as const;

const demoAuthors = [
  {
    slug: 'amara-nwosu',
    name: 'Amara Nwosu',
    countryCode: 'NG',
    bio: 'A Lagos-based writer exploring community, memory, and everyday science.',
  },
  {
    slug: 'elena-rossi',
    name: 'Elena Rossi',
    countryCode: 'IT',
    bio: 'An independent researcher writing about resilient cities and public space.',
  },
  {
    slug: 'kenji-sato',
    name: 'Kenji Sato',
    countryCode: 'JP',
    bio: 'A technology educator focused on responsible, human-centred computing.',
  },
] as const;

const demoCategories = [
  { slug: 'fiction', name: 'Fiction' },
  { slug: 'science', name: 'Science' },
  { slug: 'technology', name: 'Technology' },
  { slug: 'research', name: 'Research' },
  { slug: 'culture', name: 'Culture' },
] as const;

const demoTags = [
  { slug: 'climate', name: 'Climate' },
  { slug: 'community', name: 'Community' },
  { slug: 'responsible-ai', name: 'Responsible AI' },
  { slug: 'urban-life', name: 'Urban life' },
] as const;

const demoPublications = [
  {
    slug: 'the-tide-between-us',
    title: 'The Tide Between Us',
    subtitle: 'A story of small harbours and second chances',
    description:
      'An original work of fiction about neighbours rebuilding a coastal reading room after a season of unusually high tides.',
    type: PublicationType.BOOK,
    languageCode: 'en',
    pageCount: 248,
    estimatedMinutes: 38,
    authorSlug: 'amara-nwosu',
    categorySlugs: ['fiction', 'culture'],
    tagSlugs: ['community', 'climate'],
  },
  {
    slug: 'gardens-after-rain',
    title: 'Gardens After Rain',
    subtitle: 'Notes on neighbourhood growing',
    description:
      'A practical, original article on shared gardens, local food systems, and welcoming public green spaces.',
    type: PublicationType.ARTICLE,
    languageCode: 'en',
    pageCount: 18,
    estimatedMinutes: 12,
    authorSlug: 'amara-nwosu',
    categorySlugs: ['science', 'culture'],
    tagSlugs: ['community', 'climate'],
  },
  {
    slug: 'measuring-a-walkable-city',
    title: 'Measuring a Walkable City',
    subtitle: 'A field guide to neighbourhood mobility',
    description:
      'An original research brief on approachable ways to study safe, accessible walking routes in growing cities.',
    type: PublicationType.RESEARCH,
    languageCode: 'en',
    pageCount: 42,
    estimatedMinutes: 24,
    authorSlug: 'elena-rossi',
    categorySlugs: ['research', 'science'],
    tagSlugs: ['urban-life', 'climate'],
  },
  {
    slug: 'small-models-clear-boundaries',
    title: 'Small Models, Clear Boundaries',
    subtitle: 'A field note on responsible AI tools',
    description:
      'An original technology explainer about evaluating smaller machine-learning tools with transparent limits and human oversight.',
    type: PublicationType.ARTICLE,
    languageCode: 'en',
    pageCount: 24,
    estimatedMinutes: 15,
    authorSlug: 'kenji-sato',
    categorySlugs: ['technology', 'research'],
    tagSlugs: ['responsible-ai'],
  },
  {
    slug: 'the-map-room-letters',
    title: 'The Map Room Letters',
    subtitle: 'An imagined archive of a changing town',
    description:
      'An original serialized story told through fictional letters exchanged by neighbours documenting their town.',
    type: PublicationType.SERIAL,
    languageCode: 'en',
    pageCount: 96,
    estimatedMinutes: 46,
    authorSlug: 'elena-rossi',
    categorySlugs: ['fiction', 'culture'],
    tagSlugs: ['community', 'urban-life'],
  },
] as const;

async function seed(): Promise<void> {
  const demoPassword = process.env.DEMO_SEED_PASSWORD;
  if (!demoPassword || demoPassword.length < 12) {
    throw new Error(
      'Set DEMO_SEED_PASSWORD to a unique local-only value of at least 12 characters before seeding.',
    );
  }

  const passwordHash = await argon2.hash(demoPassword);
  const users = new Map<string, { id: string; username: string }>();
  for (const demoUser of demoUsers) {
    const user = await upsertBy(
      () => db.orm.public.User.where({ email: demoUser.email }).first(),
      () =>
        db.orm.public.User.create({
          email: demoUser.email,
          username: demoUser.username,
          passwordHash,
        }),
      (existing) =>
        db.orm.public.User
          .where({ id: existing.id })
          .update({ passwordHash }),
    );
    await upsertBy(
      () => db.orm.public.UserProfile.where({ userId: user.id }).first(),
      () =>
        db.orm.public.UserProfile.create({
          userId: user.id,
          displayName: demoUser.displayName,
          countryCode: demoUser.countryCode,
        }),
      () =>
        db.orm.public.UserProfile
          .where({ userId: user.id })
          .update({
            displayName: demoUser.displayName,
            countryCode: demoUser.countryCode,
          }),
    );
    await upsertBy(
      () => db.orm.public.UserPreference.where({ userId: user.id }).first(),
      () => db.orm.public.UserPreference.create({ userId: user.id }),
      () => db.orm.public.UserPreference.where({ userId: user.id }).update({}),
    );
    users.set(demoUser.username, { id: user.id, username: user.username });
  }

  for (const language of [
    { code: 'en', name: 'English' },
    { code: 'it', name: 'Italian' },
    { code: 'ja', name: 'Japanese' },
    { code: 'fr', name: 'French' },
    { code: 'sw', name: 'Swahili' },
  ]) {
    await upsertBy(
      () => db.orm.public.Language.first({ code: language.code }),
      () => db.orm.public.Language.create(language),
      () =>
        db.orm.public.Language
          .where({ code: language.code })
          .update({ name: language.name }),
    );
  }

  const authors = new Map<string, { id: string }>();
  for (const authorData of demoAuthors) {
    const author = await upsertBy(
      () => db.orm.public.Author.where({ slug: authorData.slug }).first(),
      () => db.orm.public.Author.create(authorData),
      () =>
        db.orm.public.Author.where({ slug: authorData.slug }).update({
          name: authorData.name,
          bio: authorData.bio,
          countryCode: authorData.countryCode,
        }),
    );
    authors.set(authorData.slug, { id: author.id });
  }

  const categories = new Map<string, { id: string }>();
  for (const categoryData of demoCategories) {
    const category = await upsertBy(
      () => db.orm.public.Category.where({ slug: categoryData.slug }).first(),
      () => db.orm.public.Category.create(categoryData),
      () =>
        db.orm.public.Category
          .where({ slug: categoryData.slug })
          .update({ name: categoryData.name }),
    );
    categories.set(categoryData.slug, { id: category.id });
  }

  const tags = new Map<string, { id: string }>();
  for (const tagData of demoTags) {
    const tag = await upsertBy(
      () => db.orm.public.Tag.where({ slug: tagData.slug }).first(),
      () => db.orm.public.Tag.create(tagData),
      () =>
        db.orm.public.Tag.where({ slug: tagData.slug }).update({
          name: tagData.name,
        }),
    );
    tags.set(tagData.slug, { id: tag.id });
  }

  const publications = new Map<string, { id: string }>();
  for (const publicationData of demoPublications) {
    const { authorSlug, categorySlugs, tagSlugs, ...publicationFields } = publicationData;
    const publication = await upsertBy(
      () =>
        db.orm.public.Publication
          .where({ slug: publicationData.slug })
          .first(),
      () =>
        db.orm.public.Publication.create({
          ...publicationFields,
          type: publicationData.type,
          status: PublicationStatus.PUBLISHED,
          publishedAt: new Date('2025-06-15T00:00:00.000Z'),
        }),
      () =>
        db.orm.public.Publication
          .where({ slug: publicationData.slug })
          .update({
            ...publicationFields,
            type: publicationData.type,
            status: PublicationStatus.PUBLISHED,
            publishedAt: new Date('2025-06-15T00:00:00.000Z'),
          }),
    );
    publications.set(publicationData.slug, { id: publication.id });

    const author = authors.get(authorSlug);
    if (!author) throw new Error(`Missing seeded author: ${authorSlug}`);
    await upsertBy(
      () =>
        db.orm.public.PublicationAuthor
          .where({
            publicationId: publication.id,
            authorId: author.id,
            role: AuthorRole.AUTHOR,
          })
          .first(),
      () =>
        db.orm.public.PublicationAuthor.create({
          publicationId: publication.id,
          authorId: author.id,
          role: AuthorRole.AUTHOR,
        }),
      () => Promise.resolve(),
    );

    for (const categorySlug of categorySlugs) {
      const category = categories.get(categorySlug);
      if (!category) throw new Error(`Missing seeded category: ${categorySlug}`);
      await upsertBy(
        () =>
          db.orm.public.PublicationCategory
            .where({ publicationId: publication.id, categoryId: category.id })
            .first(),
        () =>
          db.orm.public.PublicationCategory.create({
            publicationId: publication.id,
            categoryId: category.id,
          }),
        () => Promise.resolve(),
      );
    }

    for (const tagSlug of tagSlugs) {
      const tag = tags.get(tagSlug);
      if (!tag) throw new Error(`Missing seeded tag: ${tagSlug}`);
      await upsertBy(
        () =>
          db.orm.public.PublicationTag
            .where({ publicationId: publication.id, tagId: tag.id })
            .first(),
        () =>
          db.orm.public.PublicationTag.create({
            publicationId: publication.id,
            tagId: tag.id,
          }),
        () => Promise.resolve(),
      );
    }

    await upsertBy(
      () =>
        db.orm.public.MediaAsset
          .where({ providerAssetId: `demo-cover-${publicationData.slug}` })
          .first(),
      () =>
        db.orm.public.MediaAsset.create({
          publicationId: publication.id,
          role: MediaRole.COVER,
          url: `https://placehold.co/600x900/png?text=${encodeURIComponent(publicationData.title)}`,
          provider: 'demo',
          providerAssetId: `demo-cover-${publicationData.slug}`,
          mimeType: 'image/png',
          width: 600,
          height: 900,
        }),
      () =>
        db.orm.public.MediaAsset
          .where({ providerAssetId: `demo-cover-${publicationData.slug}` })
          .update({ publicationId: publication.id, role: MediaRole.COVER }),
    );
  }

  const reader = users.get('amina_reads');
  const followedReader = users.get('luca_reads');
  if (!reader || !followedReader) throw new Error('Missing seeded demo users');
  await upsertBy(
    () =>
      db.orm.public.UserFollow
        .where({
          followerId: reader.id,
          followingId: followedReader.id,
        })
        .first(),
    () =>
      db.orm.public.UserFollow.create({
        followerId: reader.id,
        followingId: followedReader.id,
      }),
    () => Promise.resolve(),
  );

  const firstPublication = publications.get('the-tide-between-us');
  const researchPublication = publications.get('measuring-a-walkable-city');
  if (!firstPublication || !researchPublication) {
    throw new Error('Missing seeded demo publications');
  }

  await upsertBy(
    () =>
      db.orm.public.LibraryEntry
        .where({ userId: reader.id, publicationId: firstPublication.id })
        .first(),
    () =>
      db.orm.public.LibraryEntry.create({
        userId: reader.id,
        publicationId: firstPublication.id,
      }),
    () => Promise.resolve(),
  );
  await upsertBy(
    () =>
      db.orm.public.ReadingProgress
        .where({ userId: reader.id, publicationId: firstPublication.id })
        .first(),
    () =>
      db.orm.public.ReadingProgress.create({
        userId: reader.id,
        publicationId: firstPublication.id,
        currentPage: 54,
        percentComplete: '21.77',
      }),
    () =>
      db.orm.public.ReadingProgress
        .where({ userId: reader.id, publicationId: firstPublication.id })
        .update({
          currentPage: 54,
          percentComplete: '21.77',
          lastReadAt: new Date(),
        }),
  );

  const existingPlaylist = await db.orm.public.ReadingPlaylist
    .where({ ownerId: reader.id, name: 'Curious minds' })
    .first();
  const playlist = existingPlaylist
    ? (await db.orm.public.ReadingPlaylist
        .where({ id: existingPlaylist.id })
        .update({
          description: 'Original stories and research for an open-minded reading hour.',
          visibility: PlaylistVisibility.PUBLIC,
        }))!
    : await db.orm.public.ReadingPlaylist.create({
        ownerId: reader.id,
        name: 'Curious minds',
        description: 'Original stories and research for an open-minded reading hour.',
        visibility: PlaylistVisibility.PUBLIC,
      });

  for (const [position, publication] of [
    firstPublication,
    researchPublication,
  ].entries()) {
    await upsertBy(
      () =>
        db.orm.public.PlaylistItem
          .where({
            playlistId: playlist.id,
            publicationId: publication.id,
          })
          .first(),
      () =>
        db.orm.public.PlaylistItem.create({
          playlistId: playlist.id,
          publicationId: publication.id,
          position,
        }),
      () =>
        db.orm.public.PlaylistItem
          .where({
            playlistId: playlist.id,
            publicationId: publication.id,
          })
          .update({ position }),
    );
  }

  for (const activity of [
    {
      id: '00000000-0000-4000-8000-000000000001',
      userId: reader.id,
      publicationId: firstPublication.id,
      type: ActivityType.STARTED_READING,
      visibility: Visibility.FOLLOWERS,
    },
    {
      id: '00000000-0000-4000-8000-000000000002',
      userId: reader.id,
      publicationId: researchPublication.id,
      type: ActivityType.ADDED_TO_LIBRARY,
      visibility: Visibility.FOLLOWERS,
    },
  ]) {
    await upsertBy(
      () => db.orm.public.ReadingActivity.first({ id: activity.id }),
      () => db.orm.public.ReadingActivity.create(activity),
      () => Promise.resolve(),
    );
  }

  console.log('Seeded LibbyApp demo users, original publications, and reading data.');
  await db.close();
}

seed().catch((error: unknown) => {
  console.error('LibbyApp seed failed:', error);
  process.exitCode = 1;
});
