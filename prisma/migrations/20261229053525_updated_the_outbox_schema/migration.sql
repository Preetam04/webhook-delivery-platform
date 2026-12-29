/*
  Warnings:

  - You are about to drop the column `eventType` on the `Outbox` table. All the data in the column will be lost.
  - Added the required column `type` to the `Outbox` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "OutboxType" AS ENUM ('DELIVERY_READY', 'DELIVERY_RETRY', 'DELIVERY_FAILED', 'DELIVERY_RECOVERED');

-- AlterTable
ALTER TABLE "Outbox" DROP COLUMN "eventType",
ADD COLUMN     "availableAt" TIMESTAMP(3),
ADD COLUMN     "type" "OutboxType" NOT NULL;
