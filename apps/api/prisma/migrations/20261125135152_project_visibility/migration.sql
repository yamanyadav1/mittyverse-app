-- CreateEnum
CREATE TYPE "Visibility" AS ENUM ('PUBLIC', 'MENTORS', 'PRIVATE');

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "visibility" "Visibility" NOT NULL DEFAULT 'PUBLIC';
