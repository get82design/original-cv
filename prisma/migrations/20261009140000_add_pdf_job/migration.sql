-- CreateEnum
CREATE TYPE "PdfJobStatus" AS ENUM ('PENDING', 'RUNNING', 'READY', 'FAILED');

-- CreateTable
CREATE TABLE "PdfJob" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "status" "PdfJobStatus" NOT NULL DEFAULT 'PENDING',
    "variant" "DownloadVariant" NOT NULL,
    "signatureVariant" TEXT,
    "errorMessage" TEXT,
    "pdfUrl" TEXT,
    "primaryColorName" TEXT,
    "userId" TEXT NOT NULL,
    "cvId" TEXT NOT NULL,

    CONSTRAINT "PdfJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PdfJob_userId_cvId_status_idx" ON "PdfJob"("userId", "cvId", "status");

-- CreateIndex
CREATE INDEX "PdfJob_status_createdAt_idx" ON "PdfJob"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PdfJob_userId_idx" ON "PdfJob"("userId");

-- CreateIndex
CREATE INDEX "PdfJob_cvId_idx" ON "PdfJob"("cvId");

-- AddForeignKey
ALTER TABLE "PdfJob" ADD CONSTRAINT "PdfJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PdfJob" ADD CONSTRAINT "PdfJob_cvId_fkey" FOREIGN KEY ("cvId") REFERENCES "CV"("id") ON DELETE CASCADE ON UPDATE CASCADE;
