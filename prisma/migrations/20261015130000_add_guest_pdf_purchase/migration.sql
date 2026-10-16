-- AlterEnum
ALTER TYPE "OrderKind" ADD VALUE 'GUEST_PDF';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN "customerEmail" TEXT;

-- CreateTable
CREATE TABLE "GuestPdfPurchase" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "snapshot" JSONB,
    "primaryColorName" TEXT,
    "downloadToken" TEXT NOT NULL,
    "status" "PdfJobStatus" NOT NULL DEFAULT 'PENDING',
    "pdfUrl" TEXT,
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuestPdfPurchase_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GuestPdfPurchase_orderId_key" ON "GuestPdfPurchase"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "GuestPdfPurchase_downloadToken_key" ON "GuestPdfPurchase"("downloadToken");

-- CreateIndex
CREATE INDEX "GuestPdfPurchase_status_createdAt_idx" ON "GuestPdfPurchase"("status", "createdAt");

-- CreateIndex
CREATE INDEX "GuestPdfPurchase_expiresAt_idx" ON "GuestPdfPurchase"("expiresAt");

-- AddForeignKey
ALTER TABLE "GuestPdfPurchase" ADD CONSTRAINT "GuestPdfPurchase_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
