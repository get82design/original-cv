-- CreateEnum
CREATE TYPE "CreditSpendKind" AS ENUM ('CV_SLOT', 'TEMPLATE_UNLOCK');

-- CreateEnum
CREATE TYPE "CreditSpendMethod" AS ENUM ('FREE', 'PAID');

-- CreateTable
CREATE TABLE "CreditSpend" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "kind" "CreditSpendKind" NOT NULL,
    "method" "CreditSpendMethod" NOT NULL,
    "creditsSpent" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "templateId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreditSpend_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CreditSpend_userId_createdAt_idx" ON "CreditSpend"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "CreditSpend_createdAt_idx" ON "CreditSpend"("createdAt");

-- CreateIndex
CREATE INDEX "CreditSpend_kind_createdAt_idx" ON "CreditSpend"("kind", "createdAt");

-- AddForeignKey
ALTER TABLE "CreditSpend" ADD CONSTRAINT "CreditSpend_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
