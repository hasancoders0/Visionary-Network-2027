-- Align databases created before the Project lifetime total was added to the schema.
ALTER TABLE public."Project"
  ADD COLUMN IF NOT EXISTS "totalWorkSeconds" INTEGER NOT NULL DEFAULT 0;
