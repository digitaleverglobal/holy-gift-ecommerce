/* global db, print, printjson */
// Backfill: set confirmed_at on orders that are currently "confirmed" but
// have none. Orders created directly in "confirmed" (dashboard create,
// make-confirm, bulk-confirm, import) and orders confirmed before confirmed_at
// existed are missing it, so they do not show up in the "Confirmed Created At"
// filter.
//
// For each such order, confirmed_at = order_status_added_at, which is when the
// order entered its current status. That is "confirmed" for these orders.
//
// How to run: open the database in MongoDB Compass, open the mongosh tab
// (">_MONGOSH" at the bottom), make sure it is on the right database
// (`use <database name>`), paste this whole file and press Enter.
// Run it once with DRY_RUN = true and check the summary, then set it to false.

const DRY_RUN = true;

const orders = db.orders;

const filter = {
  order_status: "confirmed",
  confirmed_at: { $exists: false },
};

const matchCount = orders.countDocuments(filter);
print(`Confirmed orders without confirmed_at: ${matchCount}`);

if (DRY_RUN) {
  print("DRY_RUN is true: nothing was changed.");
  printjson(
    orders
      .find(filter, { invoice_id: 1, order_status_added_at: 1, createdAt: 1 })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray(),
  );
} else {
  const result = orders.updateMany(filter, [
    {
      $set: {
        confirmed_at: { $ifNull: ["$order_status_added_at", "$createdAt"] },
      },
    },
  ]);
  print(`Matched: ${result.matchedCount}, modified: ${result.modifiedCount}`);
}
