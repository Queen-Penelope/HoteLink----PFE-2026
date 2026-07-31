/*
  Warnings:

  - You are about to drop the column `supplierId` on the `FileImport` table. All the data in the column will be lost.
  - You are about to drop the column `supplierId` on the `HotelCleaned` table. All the data in the column will be lost.
  - You are about to drop the `Supplier` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `suplierId` to the `FileImport` table without a default value. This is not possible if the table is not empty.
  - Added the required column `suplierId` to the `HotelCleaned` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "FileImport" DROP CONSTRAINT "FileImport_supplierId_fkey";

-- DropForeignKey
ALTER TABLE "HotelCleaned" DROP CONSTRAINT "HotelCleaned_supplierId_fkey";

-- AlterTable
ALTER TABLE "FileImport" DROP COLUMN "supplierId",
ADD COLUMN     "suplierId" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "HotelCleaned" DROP COLUMN "supplierId",
ADD COLUMN     "suplierId" INTEGER NOT NULL;

-- DropTable
DROP TABLE "Supplier";

-- CreateTable
CREATE TABLE "Suplier" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "contractDate" TIMESTAMP(3) NOT NULL,
    "picture" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Suplier_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Suplier_code_key" ON "Suplier"("code");

-- AddForeignKey
ALTER TABLE "FileImport" ADD CONSTRAINT "FileImport_suplierId_fkey" FOREIGN KEY ("suplierId") REFERENCES "Suplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotelCleaned" ADD CONSTRAINT "HotelCleaned_suplierId_fkey" FOREIGN KEY ("suplierId") REFERENCES "Suplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
