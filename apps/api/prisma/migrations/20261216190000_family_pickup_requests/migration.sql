-- AlterTable
ALTER TABLE "PickupPass" ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "familyNumber" TEXT,
ADD COLUMN     "requestedById" TEXT;

-- CreateTable
CREATE TABLE "FamilyPickupCard" (
    "number" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "photo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FamilyPickupCard_pkey" PRIMARY KEY ("number")
);

-- CreateIndex
CREATE INDEX "FamilyPickupCard_parentId_childId_idx" ON "FamilyPickupCard"("parentId", "childId");

-- AddForeignKey
ALTER TABLE "FamilyPickupCard" ADD CONSTRAINT "FamilyPickupCard_parentId_childId_fkey" FOREIGN KEY ("parentId", "childId") REFERENCES "ParentLink"("parentId", "childId") ON DELETE CASCADE ON UPDATE CASCADE;
