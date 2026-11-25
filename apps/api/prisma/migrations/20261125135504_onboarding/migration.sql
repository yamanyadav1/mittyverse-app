-- AlterTable
ALTER TABLE "User" ADD COLUMN     "availability" JSONB,
ADD COLUMN     "dateOfBirth" DATE,
ADD COLUMN     "grade" TEXT,
ADD COLUMN     "interests" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "learningFormat" TEXT,
ADD COLUMN     "learningNeeds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "school" TEXT,
ADD COLUMN     "topInterest" TEXT;
