ALTER TABLE "media_assets"
  ADD COLUMN "uploadedById" UUID;

CREATE INDEX "media_assets_uploadedById_createdAt_idx"
  ON "media_assets"("uploadedById", "createdAt");

ALTER TABLE "media_assets"
  ADD CONSTRAINT "media_assets_uploadedById_fkey"
  FOREIGN KEY ("uploadedById") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "users"
  ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);
