// Single source of truth for challan pricing. Keep this in sync with the
// server-side enforcement when payments are wired (never trust the client total).

/** Convenience fee per challan = flat base + % of that challan's amount, BEFORE GST.
 *  Keep the percentage >= ~2.9% so it always covers Razorpay's cut (2.36%, or 2.83%
 *  with the 0.4% UPI MDR on amounts > ₹2,000) — a flat-only fee loses money on
 *  high-value challans. Mirror of backend challan-pricing.ts — keep in sync. */
export const CONVENIENCE_FEE_BASE = 39;
export const CONVENIENCE_FEE_PERCENT = 2.9;

/** Your pre-GST fee for a single challan, in rupees. Rounds the % part to paise to
 *  match the paise-precision backend exactly (server total is authoritative). */
export function convenienceFeeForChallan(amount: number): number {
  return CONVENIENCE_FEE_BASE + Math.round((Number(amount) || 0) * CONVENIENCE_FEE_PERCENT) / 100;
}
/** GST on the convenience fee. We are NOT GST-registered, so we charge 0 and the GST
 *  line is hidden everywhere. Set back to 0.18 if/when we register — the plumbing
 *  (gst field, gstAmount column) stays wired so re-enabling is just this one change. */
export const GST_RATE = 0;
/**
 * Payment-gateway cut passed through to the customer, as a % of the payable.
 * Razorpay currently deducts 0 on this account, so default 0. If they start
 * charging (e.g. 2.36%), set this and the gateway line appears automatically —
 * guaranteeing you never absorb the MDR.
 */
export const GATEWAY_FEE_PERCENT = 0;

export interface PriceBreakdown {
  count: number;
  challanTotal: number;
  convenienceFee: number; // baseFee + percentFee (total fee, used for GST/profit)
  baseFee: number; // the flat ₹39 × count part — shown as "Convenience fee"
  percentFee: number; // the 2.9% part — shown as a separate "Processing fee" row
  gst: number;
  gatewayFee: number;
  total: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computePricing(challanAmounts: number[]): PriceBreakdown {
  const count = challanAmounts.length;
  const challanTotal = challanAmounts.reduce((s, a) => s + (Number(a) || 0), 0);
  const convenienceFee = round2(challanAmounts.reduce((s, a) => s + convenienceFeeForChallan(a), 0));
  const baseFee = count * CONVENIENCE_FEE_BASE;
  const percentFee = round2(convenienceFee - baseFee); // the 2.9% part; base + percent === convenienceFee
  const gst = round2(convenienceFee * GST_RATE);
  const beforeGateway = challanTotal + convenienceFee + gst;
  const gatewayFee =
    GATEWAY_FEE_PERCENT > 0 ? round2(beforeGateway * (GATEWAY_FEE_PERCENT / 100)) : 0;
  const total = round2(beforeGateway + gatewayFee);
  return { count, challanTotal, convenienceFee, baseFee, percentFee, gst, gatewayFee, total };
}

export function formatINR(n: number): string {
  // Whole rupees show no decimals; fractional amounts show 2.
  return Number.isInteger(n)
    ? `₹${n.toLocaleString('en-IN')}`
    : `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
