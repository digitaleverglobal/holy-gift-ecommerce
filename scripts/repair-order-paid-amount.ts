/**
 * Repair: orders whose paid_amount was never set at creation time.
 *
 * Bug: POST /api/admin/order (Create Order page) stored payments as
 * `advance_payment` + OrderPayment records but left `paid_amount` at 0 and
 * `payment_status` at "unpaid". Result: order details showed the full amount
 * as due, and editing/deleting those payment records failed with
 * "paid_amount (-X) is less than minimum allowed value (0)".
 *
 * Two affected groups are reported separately:
 *   A) Orders that HAVE OrderPayment records whose sum > paid_amount.
 *      Fix: paid_amount = min(grand_total, sum of records).
 *   B) Orders with NO payment records, paid_amount = 0, advance_payment > 0
 *      (advance entered on Create Order without itemised payments).
 *      Fix: paid_amount = min(grand_total, advance_payment).
 * For both: due_amount = grand_total - paid_amount, payment_status derived.
 *
 * DRY RUN by default — prints what would change, writes nothing.
 *   npx tsx scripts/repair-order-paid-amount.ts            # dry run
 *   npx tsx scripts/repair-order-paid-amount.ts --apply    # write changes
 *   add --only-a or --only-b to restrict to one group
 */

import mongoose from "mongoose";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is not defined (expected in .env.local).");
}

const APPLY = process.argv.includes("--apply");
const ONLY_A = process.argv.includes("--only-a");
const ONLY_B = process.argv.includes("--only-b");

type Fix = {
  group: "A" | "B";
  _id: mongoose.Types.ObjectId;
  invoice_id?: string;
  grand_total: number;
  old: { paid: number; due: number; status?: string };
  next: { paid: number; due: number; status: string };
  basis: number;
};

const round2 = (n: number) => Number(n.toFixed(2));

function derive(grandTotal: number, paid: number) {
  const p = round2(Math.max(0, Math.min(grandTotal, paid)));
  return {
    paid: p,
    due: round2(Math.max(0, grandTotal - p)),
    status: p <= 0 ? "unpaid" : p >= grandTotal ? "paid" : "partial",
  };
}

async function main() {
  await mongoose.connect(MONGODB_URI as string);
  const db = mongoose.connection.db!;
  const orders = db.collection("orders");
  const payments = db.collection("orderpayments");

  const fixes: Fix[] = [];

  // ---- Group A: payment records exceed paid_amount ----
  if (!ONLY_B) {
    const sums = await payments
      .aggregate<{ _id: mongoose.Types.ObjectId; total: number }>([
        { $group: { _id: "$order_id", total: { $sum: "$amount" } } },
      ])
      .toArray();
    const sumByOrder = new Map(sums.map((s) => [String(s._id), s.total]));

    const candidates = await orders
      .find(
        { _id: { $in: sums.map((s) => s._id) } },
        {
          projection: {
            invoice_id: 1,
            grand_total: 1,
            paid_amount: 1,
            due_amount: 1,
            payment_status: 1,
          },
        },
      )
      .toArray();

    for (const o of candidates) {
      const total = sumByOrder.get(String(o._id)) || 0;
      const paid = o.paid_amount || 0;
      if (round2(total) <= round2(paid)) continue;
      fixes.push({
        group: "A",
        _id: o._id as any,
        invoice_id: o.invoice_id,
        grand_total: o.grand_total || 0,
        old: { paid, due: o.due_amount || 0, status: o.payment_status },
        next: derive(o.grand_total || 0, total),
        basis: total,
      });
    }
  }

  // ---- Group B: advance only, no payment records, paid_amount 0 ----
  if (!ONLY_A) {
    const withRecords = await payments.distinct("order_id");
    const candidates = await orders
      .find(
        {
          _id: { $nin: withRecords },
          advance_payment: { $gt: 0 },
          $or: [{ paid_amount: 0 }, { paid_amount: { $exists: false } }],
        },
        {
          projection: {
            invoice_id: 1,
            grand_total: 1,
            paid_amount: 1,
            due_amount: 1,
            payment_status: 1,
            advance_payment: 1,
          },
        },
      )
      .toArray();

    for (const o of candidates) {
      fixes.push({
        group: "B",
        _id: o._id as any,
        invoice_id: o.invoice_id,
        grand_total: o.grand_total || 0,
        old: {
          paid: o.paid_amount || 0,
          due: o.due_amount || 0,
          status: o.payment_status,
        },
        next: derive(o.grand_total || 0, o.advance_payment),
        basis: o.advance_payment,
      });
    }
  }

  for (const group of ["A", "B"] as const) {
    const rows = fixes.filter((f) => f.group === group);
    console.log(
      `\n=== Group ${group}: ${rows.length} order(s) — ${
        group === "A"
          ? "payment records sum > paid_amount"
          : "advance_payment only, paid_amount 0"
      } ===`,
    );
    for (const f of rows) {
      console.log(
        `${f.invoice_id ?? f._id} | total ${f.grand_total} | ${
          group === "A" ? "records" : "advance"
        } ${f.basis} | paid ${f.old.paid} -> ${f.next.paid} | due ${
          f.old.due
        } -> ${f.next.due} | status ${f.old.status} -> ${f.next.status}`,
      );
    }
  }

  if (!APPLY) {
    console.log(
      `\nDRY RUN — nothing written. Re-run with --apply to fix ${fixes.length} order(s).`,
    );
    return;
  }

  if (fixes.length > 0) {
    const res = await orders.bulkWrite(
      fixes.map((f) => ({
        updateOne: {
          // Guard on the old paid_amount so concurrent changes aren't clobbered.
          // (null also matches a missing field, which reads as 0 above.)
          filter: {
            _id: f._id,
            paid_amount: f.old.paid === 0 ? { $in: [0, null] } : f.old.paid,
          },
          update: {
            $set: {
              paid_amount: f.next.paid,
              due_amount: f.next.due,
              payment_status: f.next.status,
            },
          },
        },
      })),
    );
    console.log(
      `\nApplied: ${res.modifiedCount} of ${fixes.length} order(s) updated.`,
    );
  } else {
    console.log("\nNothing to fix.");
  }
}

main()
  .catch((err) => {
    console.error("Repair failed:", err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
