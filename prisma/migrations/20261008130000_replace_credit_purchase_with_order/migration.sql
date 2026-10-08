-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PAID', 'EXPIRED', 'REFUNDED', 'PARTIALLY_REFUNDED');

-- CreateEnum
CREATE TYPE "OrderKind" AS ENUM ('CREDIT_PACK');

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "status" "OrderStatus" NOT NULL,
    "kind" "OrderKind" NOT NULL DEFAULT 'CREDIT_PACK',
    "creditPackId" TEXT,
    "productLabel" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'eur',
    "stripeSessionId" TEXT NOT NULL,
    "stripePaymentIntentId" TEXT,
    "stripePriceId" TEXT NOT NULL,
    "downloadCredits" INTEGER NOT NULL DEFAULT 0,
    "freeDownloads" INTEGER NOT NULL DEFAULT 0,
    "creditsReclaimed" INTEGER NOT NULL DEFAULT 0,
    "freeReclaimed" INTEGER NOT NULL DEFAULT 0,
    "refundedAmountCents" INTEGER NOT NULL DEFAULT 0,
    "refundedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- Reprend les achats déjà crédités comme commandes payées.
INSERT INTO "Order" (
    "id",
    "userId",
    "status",
    "kind",
    "creditPackId",
    "productLabel",
    "amountCents",
    "currency",
    "stripeSessionId",
    "stripePriceId",
    "downloadCredits",
    "freeDownloads",
    "creditsReclaimed",
    "freeReclaimed",
    "refundedAmountCents",
    "paidAt",
    "createdAt",
    "updatedAt"
)
SELECT
    cp."id",
    cp."userId",
    'PAID'::"OrderStatus",
    'CREDIT_PACK'::"OrderKind",
    cp."creditPackId",
    COALESCE(pack."name", 'Pack'),
    COALESCE(pack."priceCents", 0),
    'eur',
    cp."stripeSessionId",
    cp."stripePriceId",
    cp."downloadCredits",
    cp."freeDownloads",
    0,
    0,
    0,
    cp."createdAt",
    cp."createdAt",
    cp."createdAt"
FROM "CreditPurchase" cp
LEFT JOIN "CreditPack" pack ON pack."id" = cp."creditPackId";

-- DropForeignKey
ALTER TABLE "CreditPurchase" DROP CONSTRAINT "CreditPurchase_userId_fkey";

-- DropTable
DROP TABLE "CreditPurchase";

-- CreateIndex
CREATE UNIQUE INDEX "Order_stripeSessionId_key" ON "Order"("stripeSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_stripePaymentIntentId_key" ON "Order"("stripePaymentIntentId");

-- CreateIndex
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Order_paidAt_idx" ON "Order"("paidAt");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
