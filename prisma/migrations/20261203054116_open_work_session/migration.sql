-- AlterTable
ALTER TABLE "WorkSession" ALTER COLUMN "endedAt" DROP NOT NULL,
ALTER COLUMN "durationSeconds" SET DEFAULT 0;
