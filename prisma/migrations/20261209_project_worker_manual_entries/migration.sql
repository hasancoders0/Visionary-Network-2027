CREATE TABLE "ProjectWorkerManualWorkEntry" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "minutes" INTEGER NOT NULL,
    "createdById" UUID NOT NULL,
    "updatedById" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ProjectWorkerManualWorkEntry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProjectWorkerManualWorkEntry_projectId_userId_date_key"
ON "ProjectWorkerManualWorkEntry"("projectId", "userId", "date");
CREATE INDEX "ProjectWorkerManualWorkEntry_userId_date_idx"
ON "ProjectWorkerManualWorkEntry"("userId", "date");
CREATE INDEX "ProjectWorkerManualWorkEntry_projectId_date_idx"
ON "ProjectWorkerManualWorkEntry"("projectId", "date");

ALTER TABLE "ProjectWorkerManualWorkEntry"
ADD CONSTRAINT "ProjectWorkerManualWorkEntry_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectWorkerManualWorkEntry"
ADD CONSTRAINT "ProjectWorkerManualWorkEntry_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectWorkerManualWorkEntry"
ADD CONSTRAINT "ProjectWorkerManualWorkEntry_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectWorkerManualWorkEntry"
ADD CONSTRAINT "ProjectWorkerManualWorkEntry_updatedById_fkey"
FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
