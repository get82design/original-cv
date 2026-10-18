-- CreateEnum
CREATE TYPE "AccountDeletionEventType" AS ENUM ('REQUESTED', 'RESTORED', 'PURGED');

-- CreateTable
CREATE TABLE "AccountDeletionEvent" (
    "id" TEXT NOT NULL,
    "type" "AccountDeletionEventType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccountDeletionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AccountDeletionEvent_type_createdAt_idx" ON "AccountDeletionEvent"("type", "createdAt");
