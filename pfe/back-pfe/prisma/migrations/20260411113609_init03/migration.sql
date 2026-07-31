/*
  Warnings:

  - Added the required column `updatedAt` to the `Hotel` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Hotel" ADD COLUMN     "checkInFrom" TEXT NOT NULL DEFAULT '12:00',
ADD COLUMN     "checkInTo" TEXT NOT NULL DEFAULT '12:00',
ADD COLUMN     "checkOutFrom" TEXT NOT NULL DEFAULT '00:00',
ADD COLUMN     "checkOutTo" TEXT NOT NULL DEFAULT '10:00',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;
