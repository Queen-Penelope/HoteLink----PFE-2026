/*
  Warnings:

  - Added the required column `capacity` to the `Hotel` table without a default value. This is not possible if the table is not empty.
  - Added the required column `country` to the `Hotel` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Hotel" ADD COLUMN     "capacity" INTEGER NOT NULL,
ADD COLUMN     "country" TEXT NOT NULL;
