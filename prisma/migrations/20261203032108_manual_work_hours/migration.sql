-- CreateTable
CREATE TABLE "ProjectManualWorkEntry" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "minutes" INTEGER NOT NULL,
    "createdById" UUID NOT NULL,
    "updatedById" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ProjectManualWorkEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProjectManualWorkEntry_createdById_date_idx" ON "ProjectManualWorkEntry"("createdById", "date");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectManualWorkEntry_projectId_date_key" ON "ProjectManualWorkEntry"("projectId", "date");

-- AddForeignKey
ALTER TABLE "ProjectManualWorkEntry" ADD CONSTRAINT "ProjectManualWorkEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectManualWorkEntry" ADD CONSTRAINT "ProjectManualWorkEntry_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectManualWorkEntry" ADD CONSTRAINT "ProjectManualWorkEntry_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
