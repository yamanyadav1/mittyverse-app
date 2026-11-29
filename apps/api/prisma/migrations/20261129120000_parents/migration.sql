-- Parent accounts follow one or more students.
ALTER TYPE "Role" ADD VALUE 'PARENT';

ALTER TABLE "User" ADD COLUMN "parentCode" TEXT;
CREATE UNIQUE INDEX "User_parentCode_key" ON "User"("parentCode");

CREATE TABLE "ParentLink" (
    "parentId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ParentLink_pkey" PRIMARY KEY ("parentId","childId")
);
CREATE INDEX "ParentLink_childId_idx" ON "ParentLink"("childId");
ALTER TABLE "ParentLink" ADD CONSTRAINT "ParentLink_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ParentLink" ADD CONSTRAINT "ParentLink_childId_fkey" FOREIGN KEY ("childId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
