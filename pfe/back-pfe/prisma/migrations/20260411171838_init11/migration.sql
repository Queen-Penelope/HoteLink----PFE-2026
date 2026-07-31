-- CreateTable
CREATE TABLE "HotelPending" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "stars" INTEGER,
    "address" TEXT,
    "suplierId" INTEGER NOT NULL,

    CONSTRAINT "HotelPending_pkey" PRIMARY KEY ("id")
);
