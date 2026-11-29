-- Several class types per lesson (copy the old single type over).
ALTER TABLE "Lesson" ADD COLUMN "subjects" TEXT[] DEFAULT ARRAY[]::TEXT[];
UPDATE "Lesson" SET "subjects" = ARRAY["subject"] WHERE "subject" IS NOT NULL;

-- The period a fee pays for.
ALTER TABLE "Fee" ADD COLUMN "periodStart" DATE;
ALTER TABLE "Fee" ADD COLUMN "periodEnd" DATE;
