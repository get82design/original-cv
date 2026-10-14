-- CreateEnum
CREATE TYPE "BirthDateDisplay" AS ENUM ('none', 'age', 'date');

-- AlterTable
ALTER TABLE "Profile" ADD COLUMN "birthDate" TEXT;

-- AlterTable
ALTER TABLE "CvHeader" ADD COLUMN "birthDate" TEXT,
ADD COLUMN "birthDateDisplay" "BirthDateDisplay" NOT NULL DEFAULT 'none';
