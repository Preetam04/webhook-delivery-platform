-- CreateIndex
CREATE INDEX "Outbox_published_createdAt_idx" ON "Outbox"("published", "createdAt");

-- CreateIndex
CREATE INDEX "Outbox_deliveryId_idx" ON "Outbox"("deliveryId");
