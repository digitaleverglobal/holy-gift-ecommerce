/*
 * READ-ONLY diagnostic: where do WooCommerce orders stop on their way into
 * the panel? Prints counts/statuses per pipeline stage, never payloads,
 * customer data or secrets.
 *
 *   node --env-file=.env.local scripts/diagnose-woo-orders.cjs [sinceISO]
 *
 * Pipeline: Woo webhook -> IntegrationEvent -> IntegrationJob -> Redis/BullMQ
 * -> integration worker -> Order (source_channel: "woocommerce").
 */
const mongoose = require("mongoose");

const since = new Date(process.argv[2] || Date.now() - 10 * 24 * 60 * 60 * 1000);

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const day = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+06:00" } };
  console.log(`Since ${since.toISOString()}\n`);

  console.log("== 1. Connected Woo stores");
  const stores = await db
    .collection("connectedstores")
    .find({ platform: "woocommerce" })
    .project({ display_name: 1, status: 1, is_active: 1, last_webhook_at: 1, normalized_url: 1 })
    .toArray();
  console.table(stores.map((s) => ({
    id: String(s._id), name: s.display_name, url: s.normalized_url,
    status: s.status, is_active: s.is_active, last_webhook_at: s.last_webhook_at,
  })));

  console.log("== 2. Webhooks registered on our side (status + last delivery)");
  const hooks = await db
    .collection("storewebhooks")
    .find({ connected_store_id: { $in: stores.map((s) => s._id) } })
    .project({ connected_store_id: 1, topic: 1, status: 1, last_delivery_at: 1, delivery_url: 1 })
    .toArray();
  console.table(hooks.map((h) => ({
    store: String(h.connected_store_id).slice(-6), topic: h.topic,
    status: h.status, last_delivery_at: h.last_delivery_at,
  })));

  console.log("== 3. Woo orders created per day (Asia/Dhaka)");
  console.table(await db.collection("orders").aggregate([
    { $match: { source_channel: "woocommerce", createdAt: { $gte: since } } },
    { $group: { _id: day, orders: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]).toArray());
  const lastOrder = await db.collection("orders")
    .find({ source_channel: "woocommerce" }).sort({ createdAt: -1 }).limit(1)
    .project({ createdAt: 1, external_order_id: 1 }).toArray();
  console.log("Last Woo order:", lastOrder[0] || "none", "\n");

  console.log("== 4. Inbound webhook events per day / topic / status / result");
  console.table(await db.collection("integrationevents").aggregate([
    { $match: { platform: "woocommerce", direction: "inbound", createdAt: { $gte: since } } },
    { $group: {
      _id: { day, topic: "$event_type", status: "$status", result: "$processing_result", err: "$error_code" },
      n: { $sum: 1 },
    } },
    { $sort: { "_id.day": 1, "_id.topic": 1 } },
  ]).toArray().then((rows) => rows.map((r) => ({ ...r._id, n: r.n }))));

  console.log("== 5. Recent order-event errors / ignore reasons (latest 15)");
  console.table(await db.collection("integrationevents")
    .find({
      platform: "woocommerce", event_type: /^order\./, createdAt: { $gte: since },
      $or: [{ status: { $in: ["failed", "rejected", "dead_letter"] } }, { processing_result: { $regex: /^ignored/ } }],
    })
    .sort({ createdAt: -1 }).limit(15)
    .project({ createdAt: 1, event_type: 1, external_resource_id: 1, status: 1, processing_result: 1, error_code: 1, error_message: 1, processing_message: 1 })
    .toArray()
    .then((rows) => rows.map((r) => ({
      at: r.createdAt, topic: r.event_type, woo_id: r.external_resource_id, status: r.status,
      result: r.processing_result, err: r.error_code,
      msg: String(r.error_message || r.processing_message || "").slice(0, 120),
    }))));

  console.log("== 6. Integration jobs by status (stuck pending/queued = worker or Redis down)");
  console.table(await db.collection("integrationjobs").aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $group: { _id: { type: "$job_type", status: "$status", err: "$error_code" }, n: { $sum: 1 }, oldest: { $min: "$createdAt" }, newest: { $max: "$createdAt" } } },
    { $sort: { "_id.type": 1, "_id.status": 1 } },
  ]).toArray().then((rows) => rows.map((r) => ({ ...r._id, n: r.n, oldest: r.oldest, newest: r.newest }))));

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Diagnostic failed:", err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
