import 'dotenv/config';
import {
  AuthorRole,
  ChapterStatus,
  PrismaClient,
  PublicationAccess,
  PublicationStatus,
  PublicationType,
} from '@prisma/client';

const prisma = new PrismaClient();
const publishedAt = new Date('2026-12-15T00:00:00.000Z');

const chapterSeeds = [
  {
    title: 'The Noise We Notice',
    body: `A busy day can make every request feel equally urgent. A message arrives, a reminder appears, and a passing worry asks for attention. When everything competes at once, it becomes difficult to tell what deserves a response and what can wait.

Begin by noticing the difference between volume and importance. The loudest signal is not always the most useful one. Write down what is asking for your attention, then mark the few things that genuinely matter today. This small pause turns a crowded list into a set of choices.

You do not need a perfect system. You need a moment in which you can hear yourself think.`,
  },
  {
    title: 'Making Room for Attention',
    body: `Attention is easier to direct when it has somewhere to rest. Choose one task, one conversation, or one idea. Put away the distractions you can control, and give that choice a short, clear stretch of time.

When your thoughts wander, treat that as information rather than failure. Notice what pulled you away, decide whether it needs action now, and return to what you chose. A note on paper can hold a reminder without requiring you to follow it immediately.

Small boundaries make focus more welcoming. A quiet workspace, a brief walk, or a pause between meetings can create enough space to begin again.`,
  },
  {
    title: 'Choosing What Matters',
    body: `At the end of the day, look back without grading yourself. Which moments felt useful or meaningful? Which demands took time without moving anything important forward? The answers can guide one small change for tomorrow.

Keeping what matters is a practice of returning. You will be interrupted, plans will shift, and some days will be noisy again. Each time you notice, you can choose your next step with a little more care.

The quiet signal is rarely a command. It is often a steady reminder of the work, people, and ideas you want to make room for.`,
  },
] as const;

function countWords(text: string): number {
  return text.trim().split(/\s+/u).length;
}

async function seedQuietSignal(): Promise<void> {
  const publication = await prisma.$transaction(
    async (transaction) => {
      const language = await transaction.language.upsert({
        where: { code: 'en' },
        create: { code: 'en', name: 'English' },
        update: {},
        select: { code: true },
      });
      const author = await transaction.author.upsert({
        where: { slug: 'maya-chen' },
        create: {
          slug: 'maya-chen',
          name: 'Maya Chen',
          bio: 'A practical writer exploring attention and everyday technology.',
        },
        update: {},
        select: { id: true },
      });
      const category = await transaction.category.upsert({
        where: { slug: 'technology' },
        create: { slug: 'technology', name: 'Technology' },
        update: {},
        select: { id: true },
      });

      const work = await transaction.publication.upsert({
        where: { slug: 'quiet-signal' },
        create: {
          slug: 'quiet-signal',
          title: 'The Quiet Signal',
          subtitle: 'Finding attention in a world that never stops talking',
          description:
            'A short, original field guide to finding clarity and making room for what matters.',
          type: PublicationType.BOOK,
          status: PublicationStatus.PUBLISHED,
          languageCode: language.code,
          publishedAt,
          pageCount: 18,
          estimatedMinutes: 4,
          priceMinor: 0,
          access: PublicationAccess.FREE,
        },
        update: {
          title: 'The Quiet Signal',
          subtitle: 'Finding attention in a world that never stops talking',
          description:
            'A short, original field guide to finding clarity and making room for what matters.',
          type: PublicationType.BOOK,
          status: PublicationStatus.PUBLISHED,
          languageCode: language.code,
          publishedAt,
          pageCount: 18,
          estimatedMinutes: 4,
          priceMinor: 0,
          access: PublicationAccess.FREE,
        },
        select: { id: true, slug: true },
      });

      await transaction.publicationAuthor.upsert({
        where: {
          publicationId_authorId_role: {
            publicationId: work.id,
            authorId: author.id,
            role: AuthorRole.AUTHOR,
          },
        },
        create: {
          publicationId: work.id,
          authorId: author.id,
          role: AuthorRole.AUTHOR,
        },
        update: {},
      });
      await transaction.publicationCategory.upsert({
        where: {
          publicationId_categoryId: {
            publicationId: work.id,
            categoryId: category.id,
          },
        },
        create: { publicationId: work.id, categoryId: category.id },
        update: {},
      });
      for (const [index, chapter] of chapterSeeds.entries()) {
        await transaction.publicationChapter.upsert({
          where: {
            publicationId_position: {
              publicationId: work.id,
              position: index + 1,
            },
          },
          create: {
            publicationId: work.id,
            title: chapter.title,
            position: index + 1,
            body: chapter.body,
            wordCount: countWords(chapter.body),
            isFree: true,
            status: ChapterStatus.PUBLISHED,
            publishedAt,
          },
          update: {
            title: chapter.title,
            body: chapter.body,
            wordCount: countWords(chapter.body),
            isFree: true,
            status: ChapterStatus.PUBLISHED,
            publishedAt,
          },
        });
      }

      return work;
    },
    { maxWait: 10_000, timeout: 60_000 },
  );

  console.log(`Seeded published demo publication "${publication.slug}".`);
}

seedQuietSignal()
  .catch((error: unknown) => {
    console.error('Quiet Signal seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
