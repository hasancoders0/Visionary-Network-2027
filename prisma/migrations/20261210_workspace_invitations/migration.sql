-- Add the persisted invitation lifecycle fields. IF NOT EXISTS also supports
-- databases where these fields were previously applied with prisma db push.
DO $$ BEGIN
  CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "invitationStatus" "InvitationStatus",
  ADD COLUMN IF NOT EXISTS "invitationTokenHash" TEXT,
  ADD COLUMN IF NOT EXISTS "invitationExpiresAt" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "invitationAcceptedAt" TIMESTAMPTZ(6);

CREATE UNIQUE INDEX IF NOT EXISTS "User_invitationTokenHash_key"
  ON "User"("invitationTokenHash");
