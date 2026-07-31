-- CreateEnum
CREATE TYPE "SuplierStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- AlterTable
ALTER TABLE "HotelCleaned" ADD COLUMN     "status" "SuplierStatus" NOT NULL DEFAULT 'ACTIVE';
