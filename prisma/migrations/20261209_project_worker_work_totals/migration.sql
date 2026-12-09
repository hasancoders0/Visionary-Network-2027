CREATE TABLE "ProjectWorkerWorkTotal" (
    "projectId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "totalWorkSeconds" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ProjectWorkerWorkTotal_pkey" PRIMARY KEY ("projectId", "userId")
);

CREATE INDEX "ProjectWorkerWorkTotal_userId_idx" ON "ProjectWorkerWorkTotal"("userId");

ALTER TABLE "ProjectWorkerWorkTotal"
ADD CONSTRAINT "ProjectWorkerWorkTotal_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProjectWorkerWorkTotal"
ADD CONSTRAINT "ProjectWorkerWorkTotal_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Preserve per-worker totals before old work sessions are removed by retention cleanup.
INSERT INTO "ProjectWorkerWorkTotal" ("projectId", "userId", "totalWorkSeconds", "updatedAt")
SELECT "projectId", "userId", SUM("durationSeconds")::INTEGER, CURRENT_TIMESTAMP
FROM "WorkSession"
WHERE "endedAt" IS NOT NULL AND "durationSeconds" > 0
GROUP BY "projectId", "userId"
ON CONFLICT ("projectId", "userId") DO NOTHING;
