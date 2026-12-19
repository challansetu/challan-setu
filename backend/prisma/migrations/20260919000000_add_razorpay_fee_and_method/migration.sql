-- Store Razorpay's actual commission + the payment method on captured payments,
-- so admin net profit and "settled to bank" use the real fee (not an estimate).
-- Additive + nullable; IF NOT EXISTS makes it safe where `db push` already added them.
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "razorpayFee" INTEGER;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "paymentMethod" TEXT;
