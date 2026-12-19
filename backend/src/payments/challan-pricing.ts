// Server-authoritative challan pricing. All values in PAISE (Razorpay's unit).
// Mirrors frontend/src/lib/pricing.ts — the client total is NEVER trusted; this
// is recomputed on the server from validated challan amounts.

/** Convenience fee per challan = flat base + % of that challan's amount, BEFORE GST.
 *  The percentage must stay >= ~2.9% so it always covers Razorpay's gateway cut
 *  (2% + GST = 2.36%, or 2.83% once the 0.4% UPI MDR applies on amounts > ₹2,000):
 *  a flat-only fee goes LOSS-MAKING on high-value challans, the % keeps each challan
 *  self-funding. The flat base (never below ₹39) is where our real margin comes from. */
export const CONVENIENCE_FEE_BASE_PAISE = 3900; // ₹39
export const CONVENIENCE_FEE_PERCENT = 2.9;
/** Not GST-registered → charge 0. Set to 0.18 if/when we register (field/column stay wired). */
export const GST_RATE = 0;

/** Our pre-GST fee for a single challan, in paise. */
export function convenienceFeeForChallan(amountPaise: number): number {
  return CONVENIENCE_FEE_BASE_PAISE + Math.round(Math.round(amountPaise) * (CONVENIENCE_FEE_PERCENT / 100));
}

/** Gateway cut passed through to the customer, as a % of the payable. 0 by default
 *  (Razorpay currently deducts nothing on this account). Set PAYMENT_GATEWAY_FEE_PERCENT
 *  (e.g. "2.36") if they ever start charging, so we never absorb MDR. */
export function gatewayFeePercent(): number {
  const v = parseFloat(process.env.PAYMENT_GATEWAY_FEE_PERCENT || '0');
  return Number.isFinite(v) && v > 0 ? v : 0;
}

/** Razorpay's standard effective cut (2% + 18% GST). Used ONLY to ESTIMATE net profit
 *  on older payments captured before we stored the real fee. New payments use the
 *  actual Razorpay fee (which also reflects the 0.4% UPI MDR when it applies). */
export const ESTIMATED_GATEWAY_RATE = 0.0236;
export function estimateGatewayFeePaise(totalPaise: number): number {
  return Math.round((totalPaise || 0) * ESTIMATED_GATEWAY_RATE);
}

export interface ChallanPricing {
  count: number;
  challanAmount: number; // paise — sum of the fines (paid to govt)
  convenienceFee: number; // paise — our fee (pre-GST)
  gst: number; // paise — 18% of the fee
  gatewayFee: number; // paise
  total: number; // paise — what the customer pays
}

export function computeChallanPricing(challanAmountsPaise: number[]): ChallanPricing {
  const count = challanAmountsPaise.length;
  const challanAmount = challanAmountsPaise.reduce((s, a) => s + Math.round(a), 0);
  const convenienceFee = challanAmountsPaise.reduce((s, a) => s + convenienceFeeForChallan(a), 0);
  const gst = Math.round(convenienceFee * GST_RATE);
  const beforeGateway = challanAmount + convenienceFee + gst;
  const pct = gatewayFeePercent();
  const gatewayFee = pct > 0 ? Math.round(beforeGateway * (pct / 100)) : 0;
  const total = beforeGateway + gatewayFee;
  return { count, challanAmount, convenienceFee, gst, gatewayFee, total };
}
