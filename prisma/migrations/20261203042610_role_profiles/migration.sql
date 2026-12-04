/*
  Warnings:

  - You are about to drop the column `bio` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `businessEmail` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `canManageSite` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `employmentType` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `facebookUrl` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `followUpChannel` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `githubUrl` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `image` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `linkedinUrl` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `location` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `phone` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `portfolioUrl` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `publicIntroduction` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `publicSortOrder` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `publicVisible` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `skills` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `website` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `whatsappLink` on the `User` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "User_businessEmail_key";

-- DropIndex
DROP INDEX "User_publicVisible_publicSortOrder_idx";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "bio",
DROP COLUMN "businessEmail",
DROP COLUMN "canManageSite",
DROP COLUMN "employmentType",
DROP COLUMN "facebookUrl",
DROP COLUMN "followUpChannel",
DROP COLUMN "githubUrl",
DROP COLUMN "image",
DROP COLUMN "linkedinUrl",
DROP COLUMN "location",
DROP COLUMN "name",
DROP COLUMN "phone",
DROP COLUMN "portfolioUrl",
DROP COLUMN "publicIntroduction",
DROP COLUMN "publicSortOrder",
DROP COLUMN "publicVisible",
DROP COLUMN "skills",
DROP COLUMN "title",
DROP COLUMN "website",
DROP COLUMN "whatsappLink";

-- CreateTable
CREATE TABLE "AdminProfile" (
    "userId" UUID NOT NULL,
    "name" TEXT,
    "image" TEXT,
    "businessEmail" TEXT,
    "title" TEXT,
    "canManageSite" BOOLEAN NOT NULL DEFAULT true,
    "phone" TEXT,
    "location" TEXT,
    "bio" TEXT,
    "website" TEXT,
    "linkedinUrl" TEXT,
    "facebookUrl" TEXT,
    "githubUrl" TEXT,
    "portfolioUrl" TEXT,
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "publicIntroduction" TEXT,
    "publicVisible" BOOLEAN NOT NULL DEFAULT false,
    "publicSortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "AdminProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "EmployeeProfile" (
    "userId" UUID NOT NULL,
    "name" TEXT,
    "image" TEXT,
    "businessEmail" TEXT,
    "title" TEXT,
    "employmentType" "EmploymentType",
    "canManageSite" BOOLEAN NOT NULL DEFAULT false,
    "phone" TEXT,
    "location" TEXT,
    "bio" TEXT,
    "website" TEXT,
    "linkedinUrl" TEXT,
    "facebookUrl" TEXT,
    "githubUrl" TEXT,
    "portfolioUrl" TEXT,
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "publicIntroduction" TEXT,
    "publicVisible" BOOLEAN NOT NULL DEFAULT false,
    "publicSortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "EmployeeProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "SalespersonProfile" (
    "userId" UUID NOT NULL,
    "name" TEXT,
    "image" TEXT,
    "businessEmail" TEXT,
    "title" TEXT,
    "employmentType" "EmploymentType",
    "phone" TEXT,
    "location" TEXT,
    "bio" TEXT,
    "website" TEXT,
    "linkedinUrl" TEXT,
    "facebookUrl" TEXT,
    "githubUrl" TEXT,
    "portfolioUrl" TEXT,
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "followUpChannel" "FollowUpChannel" NOT NULL DEFAULT 'EMAIL',
    "whatsappLink" TEXT,
    "publicIntroduction" TEXT,
    "publicVisible" BOOLEAN NOT NULL DEFAULT false,
    "publicSortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "SalespersonProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminProfile_businessEmail_key" ON "AdminProfile"("businessEmail");

-- CreateIndex
CREATE INDEX "AdminProfile_publicVisible_publicSortOrder_idx" ON "AdminProfile"("publicVisible", "publicSortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "EmployeeProfile_businessEmail_key" ON "EmployeeProfile"("businessEmail");

-- CreateIndex
CREATE INDEX "EmployeeProfile_publicVisible_publicSortOrder_idx" ON "EmployeeProfile"("publicVisible", "publicSortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "SalespersonProfile_businessEmail_key" ON "SalespersonProfile"("businessEmail");

-- CreateIndex
CREATE INDEX "SalespersonProfile_publicVisible_publicSortOrder_idx" ON "SalespersonProfile"("publicVisible", "publicSortOrder");

-- AddForeignKey
ALTER TABLE "AdminProfile" ADD CONSTRAINT "AdminProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeProfile" ADD CONSTRAINT "EmployeeProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalespersonProfile" ADD CONSTRAINT "SalespersonProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
