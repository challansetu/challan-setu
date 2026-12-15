-- Challan settlement context + server-computed fee breakdown on payments,
-- plus an idempotency key for order creation. All columns are additive + nullable.
ALTER TABLE "payments" ADD COLUMN "vehicleNumber" TEXT;
ALTER TABLE "payments" ADD COLUMN "challanCount" INTEGER;
ALTER TABLE "payments" ADD COLUMN "challanAmount" INTEGER;
ALTER TABLE "payments" ADD COLUMN "convenienceFee" INTEGER;
ALTER TABLE "payments" ADD COLUMN "gstAmount" INTEGER;
ALTER TABLE "payments" ADD COLUMN "gatewayFee" INTEGER;
ALTER TABLE "payments" ADD COLUMN "challansJson" JSONB;
ALTER TABLE "payments" ADD COLUMN "dedupeKey" TEXT;

-- Idempotency: the same selection (vehicle + challans + total) reuses the order.
CREATE UNIQUE INDEX "payments_dedupeKey_key" ON "payments"("dedupeKey");
