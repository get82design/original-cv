-- AlterEnum
ALTER TYPE "OrderKind" ADD VALUE 'TEMPLATE_UNLOCK';

-- AlterTable
ALTER TABLE "CVTemplate" ADD COLUMN "stripePriceId" TEXT;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN "templateId" TEXT;
