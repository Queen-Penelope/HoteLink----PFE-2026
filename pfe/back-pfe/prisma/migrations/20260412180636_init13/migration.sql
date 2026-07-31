/*
  Warnings:

  - You are about to drop the column `hasAC` on the `Room` table. All the data in the column will be lost.
  - You are about to drop the column `hasMinibar` on the `Room` table. All the data in the column will be lost.
  - You are about to drop the column `hasSafe` on the `Room` table. All the data in the column will be lost.
  - You are about to drop the column `hasShower` on the `Room` table. All the data in the column will be lost.
  - You are about to drop the column `hasTV` on the `Room` table. All the data in the column will be lost.
  - You are about to drop the column `hasWifi` on the `Room` table. All the data in the column will be lost.
  - Added the required column `updatedAt` to the `Room` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Room" DROP COLUMN "hasAC",
DROP COLUMN "hasMinibar",
DROP COLUMN "hasSafe",
DROP COLUMN "hasShower",
DROP COLUMN "hasTV",
DROP COLUMN "hasWifi",
ADD COLUMN     "agencyPercentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "bathroomAmenities" TEXT[],
ADD COLUMN     "bedTypes" TEXT[],
ADD COLUMN     "count" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'TND',
ADD COLUMN     "equipments" TEXT[],
ADD COLUMN     "isBathroomPrivate" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "formule" DROP NOT NULL,
ALTER COLUMN "formule" SET DEFAULT 'LPD',
ALTER COLUMN "view" DROP NOT NULL;
