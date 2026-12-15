// Server-authoritative challan pricing. All values in PAISE (Razorpay's unit).
// Mirrors frontend/src/lib/pricing.ts — the client total is NEVER trusted; this
// is recomputed on the server from validated challan amounts.

/** Convenience fee per challan — our revenue, BEFORE GST (so there is no loss). */
export const CONVENIENCE_FEE_PER_CHALLAN_PAISE = 4900; // ₹49
export const GST_RATE = 0.18;

/** Gateway cut passed through to the customer, as a % of the payable. 0 by default
 *  (Razorpay currently deducts nothing on this account). Set PAYMENT_GATEWAY_FEE_PERCENT
 *  (e.g. "2.36") if they ever start charging, so we never absorb MDR. */
export function gatewayFeePercent(): number {
  const v = parseFloat(process.env.PAYMENT_GATEWAY_FEE_PERCENT || '0');
  return Number.isFinite(v) && v > 0 ? v : 0;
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
  const convenienceFee = count * CONVENIENCE_FEE_PER_CHALLAN_PAISE;
  const gst = Math.round(convenienceFee * GST_RATE);
  const beforeGateway = challanAmount + convenienceFee + gst;
  const pct = gatewayFeePercent();
  const gatewayFee = pct > 0 ? Math.round(beforeGateway * (pct / 100)) : 0;
  const total = beforeGateway + gatewayFee;
  return { count, challanAmount, convenienceFee, gst, gatewayFee, total };
}
