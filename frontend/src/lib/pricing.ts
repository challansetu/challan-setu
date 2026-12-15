// Single source of truth for challan pricing. Keep this in sync with the
// server-side enforcement when payments are wired (never trust the client total).

/** Convenience fee per challan — your revenue, BEFORE GST (so there's no loss). */
export const CONVENIENCE_FEE_PER_CHALLAN = 49;
/** GST on the convenience fee (a service). Not on the challan amount (a govt fine). */
export const GST_RATE = 0.18;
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
  convenienceFee: number;
  gst: number;
  gatewayFee: number;
  total: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computePricing(challanAmounts: number[]): PriceBreakdown {
  const count = challanAmounts.length;
  const challanTotal = challanAmounts.reduce((s, a) => s + (Number(a) || 0), 0);
  const convenienceFee = count * CONVENIENCE_FEE_PER_CHALLAN;
  const gst = round2(convenienceFee * GST_RATE);
  const beforeGateway = challanTotal + convenienceFee + gst;
  const gatewayFee =
    GATEWAY_FEE_PERCENT > 0 ? round2(beforeGateway * (GATEWAY_FEE_PERCENT / 100)) : 0;
  const total = round2(beforeGateway + gatewayFee);
  return { count, challanTotal, convenienceFee, gst, gatewayFee, total };
}

export function formatINR(n: number): string {
  // Whole rupees show no decimals; fractional amounts show 2.
  return Number.isInteger(n)
    ? `₹${n.toLocaleString('en-IN')}`
    : `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
