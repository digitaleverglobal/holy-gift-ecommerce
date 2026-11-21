/**
 * READ-ONLY diagnostic: why does an order have paid_amount = 0 AND
 * due_amount = 0 while grand_total > 0?  Writes nothing.
 *
 *   node scripts/diagnose-zero-due-order.js <orderObjectId|invoiceId>
 *   node scripts/diagnose-zero-due-order.js --list     # every affected order
 *   node scripts/diagnose-zero-due-order.js --gateways # gateway on/off history
 *
 * Uses MONGODB_URI (or HG_PROD_DB_URI) from the environment / .env.local.
 * Must run where the DB is reachable (e.g. the droplet inside the DO VPC).
 */
const { MongoClient, ObjectId } = require("mongodb");
// Load .env / .env.local / .env.production if @next/env is available;
// otherwise rely on variables already exported in the shell.
try {
  require("@next/env").loadEnvConfig(process.cwd());
} catch {
  /* env vars must be set in the shell */
}

const uri = (process.env.HG_PROD_DB_URI || process.env.MONGODB_URI || "")
  .trim()
  // tolerate a value accidentally saved as "MONGODB_URI=mongodb+srv://..."
  .replace(/^MONGODB_URI=/, "");

// Orders whose money doesn't add up: grand_total - (paid + due) > 1 Tk
const MISMATCH = {
  $expr: {
    $gt: [
      {
        $subtract: [
          { $ifNull: ["$grand_total", 0] },
          {
            $add: [
              { $ifNull: ["$paid_amount", 0] },
              { $ifNull: ["$due_amount", 0] },
            ],
          },
        ],
      },
      1,
    ],
  },
};

const money = (o) =>
  `grand ${o.grand_total} | paid ${o.paid_amount ?? "-"} | due ${o.due_amount ?? "-"} | advance ${o.advance_payment ?? "-"}`;

async function listAffected(db) {
  const gateways = new Map(
    (await db.collection("paymentgateways").find().toArray()).map((g) => [
      String(g._id),
      g.type,
    ]),
  );
  const rows = await db
    .collection("orders")
    .find(MISMATCH, {
      projection: {
        invoice_id: 1, grand_total: 1, paid_amount: 1, due_amount: 1,
        advance_payment: 1, payment_status: 1, order_status: 1,
        payment_method: 1, created_by: 1, order_type: 1, createdAt: 1,
        steadfast_consignment_id: 1, pathao_consignment_id: 1,
      },
    })
    .sort({ createdAt: -1 })
    .toArray();

  const summary = new Map();
  console.log(`\n${rows.length} order(s) where paid + due < grand_total:\n`);
  for (const o of rows) {
    const origin = o.created_by ? "ADMIN create" : "LANDING checkout";
    const isSent = Boolean(o.steadfast_consignment_id || o.pathao_consignment_id);
    const sent = isSent ? " | SENT TO COURIER" : "";
    const gw = gateways.get(String(o.payment_method)) ?? "?";
    console.log(
      `${o.invoice_id} | ${o.createdAt?.toISOString()} | ${origin} | gateway ${gw} | ${o.order_status}/${o.payment_status} | ${money(o)}${sent}`,
    );
    const key = `${origin} | ${gw} | ${isSent ? "sent to courier" : "not sent"}`;
    const s = summary.get(key) ?? { orders: 0, gap: 0 };
    s.orders += 1;
    s.gap += (o.grand_total || 0) - (o.paid_amount || 0) - (o.due_amount || 0);
    summary.set(key, s);
  }

  console.log("\n=== SUMMARY (gap = grand_total - paid - due, i.e. money not accounted for) ===");
  for (const [key, s] of [...summary].sort()) {
    console.log(`${key} | ${s.orders} order(s) | gap ${s.gap}`);
  }
}

// When were online gateways switched on/off, and when were they last used?
async function gatewayReport(db) {
  const gateways = await db.collection("paymentgateways")
    .find({}, { projection: { title: 1, type: 1, status: 1, charge_option: 1, createdAt: 1, updatedAt: 1 } })
    .sort({ type: 1 }).toArray();
  console.log("\n=== GATEWAY DOCUMENTS (updatedAt = last time anyone saved it) ===");
  for (const g of gateways) {
    const [first, last] = await Promise.all(
      [1, -1].map((dir) => db.collection("orders")
        .find({ payment_method: g._id }, { projection: { invoice_id: 1, createdAt: 1 } })
        .sort({ createdAt: dir }).limit(1).next()),
    );
    const total = await db.collection("orders").countDocuments({ payment_method: g._id });
    console.log(
      `${g._id} | ${g.type} | "${g.title}" | ${g.status} | ${g.charge_option ?? "-"} | created ${g.createdAt?.toISOString()} | updated ${g.updatedAt?.toISOString()}\n` +
      `    orders: ${total} | first ${first?.invoice_id ?? "-"} ${first?.createdAt?.toISOString() ?? ""} | last ${last?.invoice_id ?? "-"} ${last?.createdAt?.toISOString() ?? ""}`,
    );
  }

  // Daily count of non-COD orders over the last 30 days
  const online = gateways.filter((g) => g.type !== "cod").map((g) => g._id);
  const since = new Date(Date.now() - 30 * 86400000);
  const days = await db.collection("orders").aggregate([
    { $match: { payment_method: { $in: online }, createdAt: { $gte: since } } },
    { $group: {
      _id: { day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Dhaka" } }, gw: "$payment_method" },
      orders: { $sum: 1 },
      neverPaid: { $sum: { $cond: [{ $gt: [{ $ifNull: ["$paid_amount", 0] }, 0] }, 0, 1] } },
    } },
    { $sort: { "_id.day": 1 } },
  ]).toArray();
  const typeOf = new Map(gateways.map((g) => [String(g._id), g.type]));
  console.log("\n=== ONLINE-GATEWAY ORDERS PER DAY, last 30 days (Dhaka time) ===", days.length ? "" : "(none)");
  days.forEach((d) => console.log(`${d._id.day} | ${typeOf.get(String(d._id.gw))} | ${d.orders} order(s) | ${d.neverPaid} never paid`));
}

async function inspect(db, key) {
  const q = ObjectId.isValid(key) && key.length === 24
    ? { _id: new ObjectId(key) }
    : { invoice_id: key };
  const o = await db.collection("orders").findOne(q);
  if (!o) return console.log("Order not found:", key);

  const gateway = o.payment_method
    ? await db.collection("paymentgateways").findOne(
        { _id: o.payment_method },
        { projection: { name: 1, type: 1, charge_option: 1 } },
      )
    : null;
  const items = await db.collection("orderitems")
    .find({ order_id: o._id }).toArray();
  const payments = await db.collection("orderpayments")
    .find({ order_id: o._id }).sort({ createdAt: 1 }).toArray();
  const notes = await db.collection("ordernotes")
    .find({ order_id: o._id }).sort({ createdAt: 1 }).toArray();
  const logs = await db.collection("activitylogs")
    .find({ $or: [{ entity_id: String(o._id) }, { entity_id: o.invoice_id }, { description: { $regex: String(o.invoice_id) } }] })
    .sort({ created_at: 1 }).limit(200).toArray();

  console.log("\n=== ORDER ===");
  console.log({
    _id: String(o._id), invoice_id: o.invoice_id, createdAt: o.createdAt,
    updatedAt: o.updatedAt, order_type: o.order_type,
    created_by: o.created_by ?? null, last_updated_by: o.last_updated_by ?? null,
    order_status: o.order_status, payment_status: o.payment_status,
    subtotal: o.subtotal, shipping_charge: o.shipping_charge,
    discount_amount: o.discount_amount, coupon_discount_amount: o.coupon_discount_amount,
    grand_total: o.grand_total, advance_payment: o.advance_payment,
    paid_amount: o.paid_amount, due_amount: o.due_amount,
    transaction_id: o.transaction_id, payment_details: o.payment_details,
    cod_change: o.cod_change, steadfast_consignment_id: o.steadfast_consignment_id,
    pathao_consignment_id: o.pathao_consignment_id, courier: o.courier,
    steadfast_sent_at: o.steadfast_sent_at, pathao_sent_at: o.pathao_sent_at,
    source_channel: o.source_channel, external_order_id: o.external_order_id,
    user_ip: o.user_ip, device_id: o.device_id,
  });
  console.log("\n=== GATEWAY ===", gateway);
  console.log("\n=== ITEMS ===");
  items.forEach((i) => console.log(`qty ${i.quantity} x ${i.unit_price} = ${(i.quantity || 0) * (i.unit_price || 0)}`));
  console.log("\n=== PAYMENT RECORDS ===", payments.length ? "" : "(none)");
  payments.forEach((p) => console.log(p.createdAt, p.amount, p.payment_method, p.note));
  console.log("\n=== NOTES ===", notes.length ? "" : "(none)");
  notes.forEach((n) => console.log(n.createdAt, n.note_type, n.content));
  console.log("\n=== ACTIVITY LOG ===", logs.length ? "" : "(none)");
  logs.forEach((l) => console.log(l.created_at, l.action_type, l.user_id, l.description, JSON.stringify(l.metadata ?? {})));

  // Verdict
  console.log("\n=== VERDICT ===");
  const gap = (o.grand_total || 0) - (o.paid_amount || 0) - (o.due_amount || 0);
  if (gap <= 1) return console.log("Money adds up (paid + due = grand_total).");
  // "internal" is the default channel for the site's own orders
  if ((o.source_channel && o.source_channel !== "internal") || o.external_order_id) {
    console.log(`Imported from a connected store (${o.source_channel ?? "external"}) - compare with the store's payment status.`);
  } else if (!o.created_by && (o.advance_payment || 0) > 0 && !(o.paid_amount > 0)) {
    console.log(
      `LANDING checkout with online pre-payment (${gateway?.type ?? "?"}) of ${o.advance_payment} that was never completed:\n` +
      "due_amount was set to grand_total - advance at order creation, but the\n" +
      "payment failed/was abandoned, so paid_amount stayed 0.",
    );
  } else if (o.created_by) {
    console.log("ADMIN-created order: grand_total/due_amount came from the browser form - check items vs grand_total and created_by above.");
  } else {
    console.log(`Unexplained gap of ${gap} - inspect status_tracking and activity log above.`);
  }
}

(async () => {
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) throw new Error("No valid MONGODB_URI / HG_PROD_DB_URI");
  const arg = process.argv[2];
  if (!arg) throw new Error("Pass an order id / invoice id, or --list");
  const client = new MongoClient(uri, { readPreference: "secondaryPreferred" });
  await client.connect();
  try {
    const db = client.db();
    if (arg === "--list") await listAffected(db);
    else if (arg === "--gateways") await gatewayReport(db);
    else await inspect(db, arg);
  } finally {
    await client.close();
  }
})().catch((e) => {
  console.error("Failed:", e.message);
  process.exitCode = 1;
});
