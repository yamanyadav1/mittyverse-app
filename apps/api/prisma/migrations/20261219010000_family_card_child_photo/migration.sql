-- AlterTable
ALTER TABLE "FamilyPickupCard" ADD COLUMN     "childPhoto" TEXT;

-- Preserve the existing child photo on cards created before this change.
UPDATE "FamilyPickupCard" AS card
SET "childPhoto" = link."pickupChildPhoto"
FROM "ParentLink" AS link
WHERE card."parentId" = link."parentId" AND card."childId" = link."childId" AND card."childPhoto" IS NULL;
