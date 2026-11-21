/**
 * Repair: landing-page orders whose online pre-payment (bKash/SSLCommerz)
 * was never completed but were saved with due_amount = grand_total - advance,
 * i.e. paid_amount = 0 AND due_amount = 0. Left alone, they go to the courier
 * with COD 0.
 *
 * Fix (only for orders NOT yet sent to a courier):
 *   due_amount = grand_total - paid_amount, payment_status = "unpaid"
 *
 * Orders already sent to Steadfast/Pathao are only LISTED - the courier may
 * have collected something, so they must be reconciled by hand.
 * Admin-created orders are skipped (see scripts/repair-order-paid-amount.ts:
 * their advance may really have been received).
 *
 * DRY RUN by default - prints what would change, writes nothing.
 *   node scripts/repair-unpaid-online-due.js            # dry run
 *   node scripts/repair-unpaid-online-due.js --apply    # write changes
 *
 * Uses MONGODB_URI (or HG_PROD_DB_URI). Run where the DB is reachable.
 */
const { MongoClient } = require("mongodb");
try {
  require("@next/env").loadEnvConfig(process.cwd());
} catch {
  /* env vars must be set in the shell */
}

const APPLY = process.argv.includes("--apply");
const uri = (process.env.HG_PROD_DB_URI || process.env.MONGODB_URI || "")
  .trim()
  .replace(/^MONGODB_URI=/, "");

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

(async () => {
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error("No valid MONGODB_URI / HG_PROD_DB_URI");
  }
  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db();
    const orders = db.collection("orders");

    const withPaymentRecords = await db
      .collection("orderpayments")
      .distinct("order_id");

    const candidates = await orders
      .find(
        {
          // Landing-page checkout only
          $or: [{ created_by: null }, { created_by: { $exists: false } }],
          _id: { $nin: withPaymentRecords },
          advance_payment: { $gt: 0 },
          $and: [
            { $or: [{ paid_amount: 0 }, { paid_amount: null }, { paid_amount: { $exists: false } }] },
            // paid + due < grand_total (by more than 1 Tk)
            {
              $expr: {
                $gt: [
                  {
                    $subtract: [
                      { $ifNull: ["$grand_total", 0] },
                      { $add: [{ $ifNull: ["$paid_amount", 0] }, { $ifNull: ["$due_amount", 0] }] },
                    ],
                  },
                  1,
                ],
              },
            },
          ],
        },
        {
          projection: {
            invoice_id: 1, grand_total: 1, paid_amount: 1, due_amount: 1,
            advance_payment: 1, payment_status: 1, order_status: 1,
            steadfast_consignment_id: 1, pathao_consignment_id: 1, createdAt: 1,
          },
        },
      )
      .sort({ createdAt: -1 })
      .toArray();

    const sent = candidates.filter((o) => o.steadfast_consignment_id || o.pathao_consignment_id);
    const fixable = candidates.filter((o) => !(o.steadfast_consignment_id || o.pathao_consignment_id));

    console.log(`\n=== ALREADY SENT TO COURIER - reconcile manually (${sent.length}) ===`);
    let sentValue = 0;
    for (const o of sent) {
      sentValue += o.grand_total || 0;
      console.log(
        `${o.invoice_id} | ${o.createdAt?.toISOString()} | ${o.order_status} | grand ${o.grand_total} | consignment ${o.steadfast_consignment_id ?? o.pathao_consignment_id}`,
      );
    }
    console.log(`Total value shipped with COD 0: ${sentValue}`);

    console.log(`\n=== FIXABLE - not sent to courier (${fixable.length}) ===`);
    const fixes = fixable.map((o) => {
      const paid = round2(o.paid_amount);
      return {
        o,
        next: { due: round2(Math.max(0, (o.grand_total || 0) - paid)), status: "unpaid" },
      };
    });
    for (const { o, next } of fixes) {
      console.log(
        `${o.invoice_id} | ${o.order_status} | grand ${o.grand_total} | due ${o.due_amount ?? 0} -> ${next.due} | payment_status ${o.payment_status} -> ${next.status}`,
      );
    }

    if (!APPLY) {
      console.log(`\nDRY RUN - nothing written. Re-run with --apply to fix ${fixes.length} order(s).`);
      return;
    }
    if (fixes.length === 0) {
      console.log("\nNothing to fix.");
      return;
    }

    const res = await orders.bulkWrite(
      fixes.map(({ o, next }) => ({
        updateOne: {
          // Guard on the old values so a concurrent change isn't clobbered
          filter: {
            _id: o._id,
            due_amount: o.due_amount ?? null,
            paid_amount: o.paid_amount === undefined ? { $in: [0, null] } : o.paid_amount,
            // null also matches a missing field (e.g. after a courier unlink)
            steadfast_consignment_id: null,
            pathao_consignment_id: null,
          },
          update: { $set: { due_amount: next.due, payment_status: next.status } },
        },
      })),
    );
    console.log(`\nApplied: ${res.modifiedCount} of ${fixes.length} order(s) updated.`);
  } finally {
    await client.close();
  }
})().catch((e) => {
  console.error("Repair failed:", e.message);
  process.exitCode = 1;
});
