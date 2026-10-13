-- CreateEnum
CREATE TYPE "TemplateStyleCategory" AS ENUM ('CLASSIC', 'MODERN', 'CREATIVE', 'PROFESSIONAL', 'BOLD');

-- AlterTable
ALTER TABLE "Account" ADD COLUMN     "refresh_token_expires_in" INTEGER,
ADD COLUMN     "session_state" TEXT;

-- AlterTable
ALTER TABLE "CV" ADD COLUMN     "previewUrlClean" TEXT;

-- AlterTable
ALTER TABLE "CVTemplate" ADD COLUMN     "styleCategory" "TemplateStyleCategory" NOT NULL DEFAULT 'CLASSIC';

-- AlterTable
ALTER TABLE "Color" ADD COLUMN     "order" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "freeDownloadsRemaining" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DownloadGrant" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DownloadGrant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");

-- CreateIndex
CREATE INDEX "PasswordResetToken_email_idx" ON "PasswordResetToken"("email");

-- CreateIndex
CREATE INDEX "DownloadGrant_userId_idx" ON "DownloadGrant"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DownloadGrant_userId_reason_key" ON "DownloadGrant"("userId", "reason");

-- CreateIndex
CREATE INDEX "CVTemplate_styleCategory_idx" ON "CVTemplate"("styleCategory");

-- CreateIndex
CREATE UNIQUE INDEX "Color_order_key" ON "Color"("order");

-- AddForeignKey
ALTER TABLE "DownloadGrant" ADD CONSTRAINT "DownloadGrant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

