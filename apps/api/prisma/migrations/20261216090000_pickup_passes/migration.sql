-- AlterEnum
ALTER TYPE "PushKind" ADD VALUE 'PICKUP_CHANGED';

-- AlterTable
ALTER TABLE "ParentLink" ADD COLUMN     "pickupChildPhoto" TEXT,
ADD COLUMN     "pickupParentPhoto" TEXT;

-- AlterTable
ALTER TABLE "PushJob" ADD COLUMN     "pickupId" TEXT;

-- CreateTable
CREATE TABLE "PickupPass" (
    "id" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "dayKey" TEXT,
    "code" TEXT,
    "delegated" BOOLEAN NOT NULL,
    "guestName" TEXT,
    "relationship" TEXT,
    "guestPhoto" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "cancelledAt" TIMESTAMP(3),
    "collectedAt" TIMESTAMP(3),
    "collectedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PickupPass_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PickupPass_dayKey_key" ON "PickupPass"("dayKey");

-- CreateIndex
CREATE UNIQUE INDEX "PickupPass_code_key" ON "PickupPass"("code");

-- CreateIndex
CREATE INDEX "PickupPass_expiresAt_idx" ON "PickupPass"("expiresAt");

-- CreateIndex
CREATE INDEX "PickupPass_parentId_childId_idx" ON "PickupPass"("parentId", "childId");

-- AddForeignKey
ALTER TABLE "PushJob" ADD CONSTRAINT "PushJob_pickupId_fkey" FOREIGN KEY ("pickupId") REFERENCES "PickupPass"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PickupPass" ADD CONSTRAINT "PickupPass_parentId_childId_fkey" FOREIGN KEY ("parentId", "childId") REFERENCES "ParentLink"("parentId", "childId") ON DELETE CASCADE ON UPDATE CASCADE;
