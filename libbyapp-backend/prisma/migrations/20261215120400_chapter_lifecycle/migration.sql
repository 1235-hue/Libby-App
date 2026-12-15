CREATE TYPE "ChapterStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'HIDDEN');

ALTER TABLE "publication_chapters"
  ADD COLUMN "status" "ChapterStatus" NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN "publishedAt" TIMESTAMP(3);

UPDATE "publication_chapters" AS chapter
SET "status" = 'PUBLISHED',
    "publishedAt" = COALESCE(chapter."publishedAt", publication."publishedAt", chapter."createdAt")
FROM "publications" AS publication
WHERE chapter."publicationId" = publication."id"
  AND publication."status" = 'PUBLISHED';

CREATE INDEX "publication_chapters_publicationId_status_position_idx"
  ON "publication_chapters"("publicationId", "status", "position");
