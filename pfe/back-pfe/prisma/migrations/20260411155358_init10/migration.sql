/*
  Warnings:

  - You are about to drop the column `status` on the `HotelCleaned` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "HotelCleaned" DROP COLUMN "status";

-- AlterTable
ALTER TABLE "Suplier" ADD COLUMN     "status" "SuplierStatus" NOT NULL DEFAULT 'ACTIVE';
