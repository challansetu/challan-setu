/*
 * Backfill the REAL Razorpay fee onto existing PAID payments.
 *
 * For every captured payment it calls the Razorpay API, reads the exact `fee`
 * (all-in, includes Razorpay's GST) and `method`, and stores them. Net profit and
 * "settled to bank" in the admin panel then reflect the real amount Razorpay
 * deducted — nothing is assumed.
 *
 * Usage (run where the PROD env vars are set):
 *   node scripts/backfill-razorpay-fees.js           # only rows missing a real fee
 *   node scripts/backfill-razorpay-fees.js --force    # re-fetch ALL paid rows
 *   node scripts/backfill-razorpay-fees.js --dry       # show what would change, write nothing
 *
 * Requires: DATABASE_URL, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET in the environment.
 */
try { require('dotenv').config(); } catch (_) { /* dotenv optional */ }

const { PrismaClient } = require('@prisma/client');
const Razorpay = require('razorpay');

const force = process.argv.includes('--force');
const dryRun = process.argv.includes('--dry');
const prisma = new PrismaClient();

const inr = (p) => `Rs ${(Number(p || 0) / 100).toFixed(2)}`;

async function main() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    console.error('Missing RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET in the environment.');
    process.exit(1);
  }
  const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });

  const where = {
    status: 'PAID',
    razorpayPaymentId: { not: null },
    ...(force ? {} : { razorpayFee: null }),
  };
  const rows = await prisma.payment.findMany({
    where,
    select: { id: true, razorpayPaymentId: true, amount: true, convenienceFee: true, challanAmount: true },
    orderBy: { createdAt: 'asc' },
  });

  console.log(`Found ${rows.length} paid payment(s) to backfill${force ? ' (force re-fetch)' : ''}${dryRun ? ' [DRY RUN]' : ''}.\n`);

  let updated = 0, notReady = 0, failed = 0;
  let sumFee = 0, sumBank = 0, sumProfit = 0;

  for (const r of rows) {
    try {
      const p = await rzp.payments.fetch(r.razorpayPaymentId);
      if (typeof p.fee !== 'number') {
        notReady++;
        console.warn(`  ${r.razorpayPaymentId}: fee not available yet (status ${p.status})`);
        continue;
      }
      const inBank = r.amount - p.fee;
      const profit = (r.convenienceFee ?? 0) - p.fee;
      sumFee += p.fee; sumBank += inBank; sumProfit += profit;

      console.log(
        `  ${r.razorpayPaymentId}  ${String(p.method || '?').padEnd(10)}` +
        `  collected ${inr(r.amount)}  fee -${inr(p.fee)}  in bank ${inr(inBank)}  profit ${inr(profit)}`,
      );

      if (!dryRun) {
        await prisma.payment.update({
          where: { id: r.id },
          data: {
            razorpayFee: p.fee,
            ...(typeof p.method === 'string' ? { paymentMethod: p.method } : {}),
          },
        });
      }
      updated++;
      await new Promise((res) => setTimeout(res, 120)); // stay under Razorpay rate limits
    } catch (e) {
      failed++;
      console.error(`  ${r.razorpayPaymentId}: ${e?.error?.description || e?.message || e}`);
    }
  }

  console.log(
    `\nDone. ${dryRun ? 'Would update' : 'Updated'} ${updated}, fee-not-ready ${notReady}, failed ${failed}.`,
  );
  console.log(`Totals across processed rows: Razorpay fees ${inr(sumFee)} | settled to bank ${inr(sumBank)} | net profit ${inr(sumProfit)}.`);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
