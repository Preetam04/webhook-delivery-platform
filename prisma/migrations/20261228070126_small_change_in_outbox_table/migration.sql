-- AddForeignKey
ALTER TABLE "Outbox" ADD CONSTRAINT "Outbox_deliveryId_fkey" FOREIGN KEY ("deliveryId") REFERENCES "Delivery"("id") ON DELETE CASCADE ON UPDATE CASCADE;
