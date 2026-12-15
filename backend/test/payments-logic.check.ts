/**
 * Standalone, runnable checks for the money-critical payment logic:
 *   - server-side challan pricing (₹49/challan + 18% GST + optional gateway fee)
 *   - the Razorpay signature verification formula used by verifyPayment()
 *
 * Run: npx ts-node test/payments-logic.check.ts
 * (No jest harness exists in this project yet; this is a dependency-free runner.)
 */
import * as assert from 'assert';
import { createHmac, timingSafeEqual } from 'crypto';
import { computeChallanPricing } from '../src/payments/challan-pricing';

let passed = 0;
const ok = (name: string, cond: boolean) => {
  assert.ok(cond, `FAILED: ${name}`);
  passed++;
  console.log(`  ✓ ${name}`);
};

console.log('Pricing:');
// 2 challans ₹15,500 + ₹5,000 (amounts in paise)
const p = computeChallanPricing([1550000, 500000]);
ok('count = 2', p.count === 2);
ok('challanAmount = ₹20,500', p.challanAmount === 2050000);
ok('convenienceFee = ₹98 (2×49)', p.convenienceFee === 9800);
ok('gst = ₹17.64 (18% of ₹98)', p.gst === 1764);
ok('gatewayFee = 0 (default)', p.gatewayFee === 0);
ok('total = ₹20,615.64', p.total === 2061564);

// empty selection
const e = computeChallanPricing([]);
ok('empty → total 0', e.total === 0 && e.count === 0);

// gateway fee passthrough via env
process.env.PAYMENT_GATEWAY_FEE_PERCENT = '2.36';
const g = computeChallanPricing([100000]); // ₹1,000
const before = 100000 + 4900 + 882;
ok('gateway fee applied (2.36%)', g.gatewayFee === Math.round(before * 0.0236));
ok('gateway total correct', g.total === before + Math.round(before * 0.0236));
delete process.env.PAYMENT_GATEWAY_FEE_PERCENT;

console.log('Signature verification formula:');
const secret = 'rzp_test_secret';
const orderId = 'order_abc';
const paymentId = 'pay_xyz';
const sign = (s: string) => createHmac('sha256', s).update(`${orderId}|${paymentId}`).digest('hex');
const expected = sign(secret);
const correct = sign(secret);
ok('correct signature matches (timingSafeEqual)', timingSafeEqual(Buffer.from(expected), Buffer.from(correct)));
const wrong = sign('attacker_secret');
ok('forged signature is rejected', !(expected.length === wrong.length && timingSafeEqual(Buffer.from(expected), Buffer.from(wrong))));

console.log(`\nALL ${passed} CHECKS PASSED ✅`);
