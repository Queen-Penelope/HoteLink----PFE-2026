/*
  Warnings:

  - You are about to drop the column `isAvailable` on the `Room` table. All the data in the column will be lost.
  - You are about to drop the column `price` on the `Room` table. All the data in the column will be lost.
  - Added the required column `formule` to the `Room` table without a default value. This is not possible if the table is not empty.
  - Added the required column `pricePerNight` to the `Room` table without a default value. This is not possible if the table is not empty.
  - Added the required column `view` to the `Room` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ViewType" AS ENUM ('MER', 'PISCINE', 'JARDIN', 'VILLE');

-- CreateEnum
CREATE TYPE "Pention" AS ENUM ('LPD', 'DP', 'PC', 'ALL_IN', 'AI_SOFT');

-- AlterTable
ALTER TABLE "Room" DROP COLUMN "isAvailable",
DROP COLUMN "price",
ADD COLUMN     "formule" "Pention" NOT NULL,
ADD COLUMN     "hasAC" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasMinibar" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasSafe" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasShower" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "hasTV" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasWifi" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "images" TEXT[],
ADD COLUMN     "linenStatus" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "pricePerNight" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'Available',
ADD COLUMN     "view" "ViewType" NOT NULL,
ALTER COLUMN "capacity" DROP DEFAULT;
