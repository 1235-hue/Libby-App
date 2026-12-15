ALTER TABLE "users"
  ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "email_outbox" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "recipient" VARCHAR(320) NOT NULL,
  "template" VARCHAR(40) NOT NULL,
  "tokenCiphertext" VARCHAR(512) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lockedAt" TIMESTAMP(3),
  "sentAt" TIMESTAMP(3),
  "failedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "email_outbox_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "email_outbox_sentAt_failedAt_availableAt_idx"
  ON "email_outbox"("sentAt", "failedAt", "availableAt");
CREATE INDEX "email_outbox_userId_createdAt_idx"
  ON "email_outbox"("userId", "createdAt");

ALTER TABLE "email_outbox"
  ADD CONSTRAINT "email_outbox_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
