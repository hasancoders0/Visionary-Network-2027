ALTER TABLE "AdminProfile" ADD COLUMN "personalEmail" TEXT,
ADD COLUMN "followUpChannel" "FollowUpChannel" NOT NULL DEFAULT 'EMAIL', ADD COLUMN "whatsappLink" TEXT;
ALTER TABLE "EmployeeProfile" ADD COLUMN "personalEmail" TEXT,
ADD COLUMN "followUpChannel" "FollowUpChannel" NOT NULL DEFAULT 'EMAIL', ADD COLUMN "whatsappLink" TEXT;
ALTER TABLE "SalespersonProfile" ADD COLUMN "personalEmail" TEXT;
