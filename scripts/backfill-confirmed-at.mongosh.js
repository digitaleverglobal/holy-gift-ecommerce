/* global db, print, printjson */
// Backfill: set confirmed_at on orders that have none, using the history of
// when each order actually moved into "confirmed".
//
// Sources, both written by the app when a status changes:
//   1. activitylogs: "Updated order status from X to confirmed" (single update)
//      and "Bulk status update from X to confirmed" (bulk update)
//   2. ordernotes: note_type "status_note", "Status updated from 'X' to 'confirmed'"
//      (public order PUT route)
//
// For each order without confirmed_at, the most recent move into "confirmed"
// (from any other status) sets confirmed_at to that moment. Orders with no
// such history are reported and left alone. Orders that are still "confirmed"
// and have no history fall back to order_status_added_at.
//
// Orders created directly in "confirmed" have no transition in these sources.
// They are handled by the create-time hook in orderSchema.ts, or by the
// fallback above while they are still confirmed.
//
// How to run: open the database in MongoDB Compass, open the mongosh tab
// (">_MONGOSH" at the bottom), make sure it is on the right database
// (`use <database name>`), paste this whole file and press Enter.
// Run it once with DRY_RUN = true and check the summary, then set it to false.

const DRY_RUN = true;

const orders = db.orders;
const activityLogs = db.activitylogs;
const orderNotes = db.ordernotes;

// Orders missing confirmed_at.
const missing = orders
  .find(
    { confirmed_at: { $exists: false } },
    { order_status: 1, order_status_added_at: 1, createdAt: 1, invoice_id: 1 },
  )
  .toArray();
const missingIds = missing.map((o) => o._id);
const missingIdStrings = missingIds.map((id) => id.toString());
print(`Orders without confirmed_at: ${missing.length}`);

// Latest move into "confirmed" per order, from activity logs.
// "from" must not be confirmed itself, so no-op re-saves are ignored.
const bestAt = {}; // orderId string -> Date
const note = (orderId, at) => {
  const prev = bestAt[orderId];
  if (!prev || at > prev) bestAt[orderId] = at;
};

activityLogs
  .find({
    entity_type: "Order",
    entity_id: { $in: missingIdStrings },
    action_type: "update",
    description: {
      $regex:
        "^(Updated order status|Bulk status update) from (?!confirmed\\b)\\S+ to confirmed(\\s|$)",
    },
  })
  .forEach((log) => note(log.entity_id, log.created_at || log.createdAt));

// Latest move into "confirmed" per order, from status notes.
orderNotes
  .find({
    order_id: { $in: missingIds },
    note_type: "status_note",
    content: {
      $regex: "^Status updated from '(?!confirmed')[^']+' to 'confirmed'",
    },
  })
  .forEach((n) => note(n.order_id.toString(), n.createdAt));

const ops = [];
let fromHistory = 0;
let fromFallback = 0;
const unmatched = [];

for (const o of missing) {
  const id = o._id.toString();
  if (bestAt[id]) {
    ops.push({
      updateOne: {
        filter: { _id: o._id, confirmed_at: { $exists: false } },
        update: { $set: { confirmed_at: bestAt[id] } },
      },
    });
    fromHistory++;
  } else if (o.order_status === "confirmed") {
    ops.push({
      updateOne: {
        filter: { _id: o._id, confirmed_at: { $exists: false } },
        update: {
          $set: { confirmed_at: o.order_status_added_at || o.createdAt },
        },
      },
    });
    fromFallback++;
  } else {
    unmatched.push({
      invoice_id: o.invoice_id,
      order_status: o.order_status,
      createdAt: o.createdAt,
    });
  }
}

print(`Will set from history:          ${fromHistory}`);
print(`Will set from fallback (still confirmed, no history): ${fromFallback}`);
print(`No history, not confirmed (skipped): ${unmatched.length}`);
if (unmatched.length > 0) {
  print("Sample of skipped orders (first 20):");
  printjson(unmatched.slice(0, 20));
}

if (DRY_RUN) {
  print("DRY_RUN is true: nothing was changed.");
} else if (ops.length > 0) {
  const result = orders.bulkWrite(ops, { ordered: false });
  print(`Modified: ${result.modifiedCount}`);
} else {
  print("Nothing to update.");
}
