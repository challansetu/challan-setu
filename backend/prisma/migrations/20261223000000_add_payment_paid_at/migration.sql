-- Track when a payment actually became PAID, so stats bucket by real payment date
-- rather than order-creation date (a late-captured payment counts on its paid day).
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "paidAt" TIMESTAMP(3);

-- Backfill existing paid rows with a best-effort paid time (sync time, else last update).
UPDATE "payments"
SET "paidAt" = COALESCE("lastSyncedAt", "updatedAt")
WHERE "status" = 'PAID' AND "paidAt" IS NULL;
