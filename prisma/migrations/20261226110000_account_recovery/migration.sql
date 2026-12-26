ALTER TABLE "User" ADD COLUMN "recoveryTokenHash" TEXT,
ADD COLUMN "recoveryExpiresAt" TIMESTAMPTZ(6),
ADD COLUMN "recoveryRequestedAt" TIMESTAMPTZ(6),
ADD COLUMN "passwordChangedAt" TIMESTAMPTZ(6);
CREATE UNIQUE INDEX "User_recoveryTokenHash_key" ON "User"("recoveryTokenHash");
