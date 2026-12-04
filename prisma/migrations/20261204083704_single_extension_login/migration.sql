-- AlterTable
ALTER TABLE "User" ADD COLUMN     "activeExtensionSessionExpiresAt" TIMESTAMPTZ(6),
ADD COLUMN     "activeExtensionSessionId" UUID;
