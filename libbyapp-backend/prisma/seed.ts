import 'dotenv/config';
import {
  ActivityType,
  AuthorRole,
  MediaRole,
  PlaylistVisibility,
  PrismaClient,
  PublicationStatus,
  PublicationType,
  Visibility,
} from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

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
    const user = await prisma.user.upsert({
      where: { email: demoUser.email },
      update: {
        passwordHash,
        profile: {
          upsert: {
            create: { displayName: demoUser.displayName, countryCode: demoUser.countryCode },
            update: { displayName: demoUser.displayName, countryCode: demoUser.countryCode },
          },
        },
        preferences: { upsert: { create: {}, update: {} } },
      },
      create: {
        email: demoUser.email,
        username: demoUser.username,
        passwordHash,
        profile: {
          create: {
            displayName: demoUser.displayName,
            countryCode: demoUser.countryCode,
          },
        },
        preferences: { create: {} },
      },
      select: { id: true, username: true },
    });
    users.set(demoUser.username, user);
  }

  for (const language of [
    { code: 'en', name: 'English' },
    { code: 'it', name: 'Italian' },
    { code: 'ja', name: 'Japanese' },
    { code: 'fr', name: 'French' },
    { code: 'sw', name: 'Swahili' },
  ]) {
    await prisma.language.upsert({
      where: { code: language.code },
      create: language,
      update: { name: language.name },
    });
  }

  const authors = new Map<string, { id: string }>();
  for (const authorData of demoAuthors) {
    const author = await prisma.author.upsert({
      where: { slug: authorData.slug },
      create: authorData,
      update: { name: authorData.name, bio: authorData.bio, countryCode: authorData.countryCode },
      select: { id: true },
    });
    authors.set(authorData.slug, author);
  }

  const categories = new Map<string, { id: string }>();
  for (const categoryData of demoCategories) {
    const category = await prisma.category.upsert({
      where: { slug: categoryData.slug },
      create: categoryData,
      update: { name: categoryData.name },
      select: { id: true },
    });
    categories.set(categoryData.slug, category);
  }

  const tags = new Map<string, { id: string }>();
  for (const tagData of demoTags) {
    const tag = await prisma.tag.upsert({
      where: { slug: tagData.slug },
      create: tagData,
      update: { name: tagData.name },
      select: { id: true },
    });
    tags.set(tagData.slug, tag);
  }

  const publications = new Map<string, { id: string }>();
  for (const publicationData of demoPublications) {
    const { authorSlug, categorySlugs, tagSlugs, ...publicationFields } = publicationData;
    const publication = await prisma.publication.upsert({
      where: { slug: publicationData.slug },
      create: {
        ...publicationFields,
        status: PublicationStatus.PUBLISHED,
        publishedAt: new Date('2025-06-15T00:00:00.000Z'),
      },
      update: {
        ...publicationFields,
        status: PublicationStatus.PUBLISHED,
        publishedAt: new Date('2025-06-15T00:00:00.000Z'),
      },
      select: { id: true },
    });
    publications.set(publicationData.slug, publication);

    const author = authors.get(authorSlug);
    if (!author) throw new Error(`Missing seeded author: ${authorSlug}`);
    await prisma.publicationAuthor.upsert({
      where: {
        publicationId_authorId_role: {
          publicationId: publication.id,
          authorId: author.id,
          role: AuthorRole.AUTHOR,
        },
      },
      create: {
        publicationId: publication.id,
        authorId: author.id,
        role: AuthorRole.AUTHOR,
      },
      update: {},
    });

    for (const categorySlug of categorySlugs) {
      const category = categories.get(categorySlug);
      if (!category) throw new Error(`Missing seeded category: ${categorySlug}`);
      await prisma.publicationCategory.upsert({
        where: {
          publicationId_categoryId: {
            publicationId: publication.id,
            categoryId: category.id,
          },
        },
        create: { publicationId: publication.id, categoryId: category.id },
        update: {},
      });
    }

    for (const tagSlug of tagSlugs) {
      const tag = tags.get(tagSlug);
      if (!tag) throw new Error(`Missing seeded tag: ${tagSlug}`);
      await prisma.publicationTag.upsert({
        where: {
          publicationId_tagId: { publicationId: publication.id, tagId: tag.id },
        },
        create: { publicationId: publication.id, tagId: tag.id },
        update: {},
      });
    }

    await prisma.mediaAsset.upsert({
      where: { providerAssetId: `demo-cover-${publicationData.slug}` },
      create: {
        publicationId: publication.id,
        role: MediaRole.COVER,
        url: `https://placehold.co/600x900/png?text=${encodeURIComponent(publicationData.title)}`,
        provider: 'demo',
        providerAssetId: `demo-cover-${publicationData.slug}`,
        mimeType: 'image/png',
        width: 600,
        height: 900,
      },
      update: { publicationId: publication.id, role: MediaRole.COVER },
    });
  }

  const reader = users.get('amina_reads');
  const followedReader = users.get('luca_reads');
  if (!reader || !followedReader) throw new Error('Missing seeded demo users');
  await prisma.userFollow.upsert({
    where: {
      followerId_followingId: {
        followerId: reader.id,
        followingId: followedReader.id,
      },
    },
    create: { followerId: reader.id, followingId: followedReader.id },
    update: {},
  });

  const firstPublication = publications.get('the-tide-between-us');
  const researchPublication = publications.get('measuring-a-walkable-city');
  if (!firstPublication || !researchPublication) {
    throw new Error('Missing seeded demo publications');
  }

  await prisma.libraryEntry.upsert({
    where: {
      userId_publicationId: {
        userId: reader.id,
        publicationId: firstPublication.id,
      },
    },
    create: { userId: reader.id, publicationId: firstPublication.id },
    update: {},
  });
  await prisma.readingProgress.upsert({
    where: {
      userId_publicationId: {
        userId: reader.id,
        publicationId: firstPublication.id,
      },
    },
    create: {
      userId: reader.id,
      publicationId: firstPublication.id,
      currentPage: 54,
      percentComplete: 21.77,
    },
    update: { currentPage: 54, percentComplete: 21.77, lastReadAt: new Date() },
  });

  const existingPlaylist = await prisma.readingPlaylist.findFirst({
    where: { ownerId: reader.id, name: 'Curious minds' },
    select: { id: true },
  });
  const playlist = existingPlaylist
    ? await prisma.readingPlaylist.update({
        where: { id: existingPlaylist.id },
        data: {
          description: 'Original stories and research for an open-minded reading hour.',
          visibility: PlaylistVisibility.PUBLIC,
        },
        select: { id: true },
      })
    : await prisma.readingPlaylist.create({
        data: {
          ownerId: reader.id,
          name: 'Curious minds',
          description: 'Original stories and research for an open-minded reading hour.',
          visibility: PlaylistVisibility.PUBLIC,
        },
        select: { id: true },
      });

  for (const [position, publication] of [
    firstPublication,
    researchPublication,
  ].entries()) {
    await prisma.playlistItem.upsert({
      where: {
        playlistId_publicationId: {
          playlistId: playlist.id,
          publicationId: publication.id,
        },
      },
      create: { playlistId: playlist.id, publicationId: publication.id, position },
      update: { position },
    });
  }

  await prisma.readingActivity.createMany({
    data: [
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
    ],
    skipDuplicates: true,
  });

  console.log('Seeded LibbyApp demo users, original publications, and reading data.');
}

seed()
  .catch((error: unknown) => {
    console.error('LibbyApp seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
