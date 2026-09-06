/** Read-only differential check against the configured DB. Never writes documents/indexes. */
import { config } from "dotenv";
import { MongoClient, ObjectId } from "mongodb";
import { isDeepStrictEqual } from "node:util";
import { performance } from "node:perf_hooks";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { orderItemLookup } from "../src/features/admin/order-management/orders/server/orderItemLookup";
import {
  hydrateOrderItems,
  lightweightOrderItemLookup,
} from "../src/features/admin/order-management/orders/server/batchOrderItems";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
const client = new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 2 });

async function main() {
  await client.connect();
  const db = client.db();
  const options = { maxTimeMS: 60000 };
  const orders = db.collection("orders");
  const aggregateItems = (pipeline: any[]) =>
    db.collection("orderitems").aggregate(pipeline, options).toArray() as any;
  // Inspect deployed join indexes; no createIndex / schema initialization.
  for (const collection of [
    "orderitems",
    "variantattributes",
    "productvariants",
    "products",
  ]) {
    const indexes = await db.collection(collection).listIndexes().toArray();
    console.log(
      JSON.stringify({
        collection,
        indexes: indexes.map((index) => index.key),
      }),
    );
  }

  const match = {
    createdAt: {
      $gte: new Date("2024-12-31T18:00:00.000Z"),
      $lte: new Date("2026-12-31T17:59:59.999Z"),
    },
  };
  // Exercise the actual route's full pagination/enrichment stage in both modes.
  // Extract only this trusted repository expression, not credentials or data.
  const route = ts.createSourceFile(
    "route.ts",
    readFileSync("src/app/api/admin/order-management/route.ts", "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  let facetExpression = "";
  const visit = (node: ts.Node) => {
    if (
      !facetExpression &&
      ts.isObjectLiteralExpression(node) &&
      node.properties.some(
        (property) =>
          ts.isPropertyAssignment(property) &&
          property.name.getText(route) === "$facet",
      )
    )
      facetExpression = node.getText(route);
    ts.forEachChild(node, visit);
  };
  visit(route);
  if (!facetExpression) throw new Error("Pagination stage not found");
  const facet = new Function(
    "skip",
    "limit",
    "useBatchedItems",
    "lightweightOrderItemLookup",
    "orderItemLookup",
    `return (${facetExpression});`,
  );
  for (let run = 1; run <= 3; run++) {
    const measured: Record<string, number> = {};
    const outputs: any[] = [];
    // Alternate execution order to reduce warm-up/order bias.
    for (const batched of run % 2 ? [false, true] : [true, false]) {
      const start = performance.now();
      const output = await orders
        .aggregate(
          [
            { $match: match },
            facet(
              0,
              2000,
              batched,
              lightweightOrderItemLookup,
              orderItemLookup,
            ),
          ],
          options,
        )
        .toArray();
      if (batched && !(await hydrateOrderItems(output[0].data, aggregateItems)))
        throw new Error("Full query requires fallback");
      measured[batched ? "batchedMs" : "legacyMs"] = Math.round(
        performance.now() - start,
      );
      outputs.push(output);
    }
    // Whole response documents, including order order, totals and all relations.
    const same = isDeepStrictEqual(outputs[0], outputs[1]);
    console.log(
      JSON.stringify({
        fullQuery: true,
        limit: 2000,
        run,
        ...measured,
        identical: same,
      }),
    );
    if (!same) throw new Error("Full query parity failed");
  }
  for (const limit of [10, 100, 500, 2000]) {
    // Fix membership and order for both queries. Compare item data only; no
    // customer data, credentials or order IDs are logged or saved.
    const selected = await orders
      .find(match, { projection: { _id: 1 } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
    const base: any[] = [
      { $match: { _id: { $in: selected.map((o) => o._id) } } },
      { $project: { _id: 1 } },
    ];
    const start = performance.now();
    const legacy = await orders
      .aggregate([...base, orderItemLookup], options)
      .toArray();
    const legacyMs = Math.round(performance.now() - start);
    const next = performance.now();
    const batched = await orders
      .aggregate([...base, lightweightOrderItemLookup], options)
      .toArray();
    if (!(await hydrateOrderItems(batched, aggregateItems)))
      throw new Error(`Fallback required for sample ${limit}`);
    const batchedMs = Math.round(performance.now() - next);
    const byId = new Map(legacy.map((o) => [String(o._id), o.items]));
    let mismatches = 0;
    for (const order of batched) {
      if (!isDeepStrictEqual(order.items, byId.get(String(order._id))))
        mismatches++;
    }
    console.log(
      JSON.stringify({
        limit,
        orders: batched.length,
        legacyMs,
        batchedMs,
        mismatches,
      }),
    );
    if (mismatches)
      throw new Error("Differential comparison failed; no order data logged");
  }

  // $documents supplies synthetic items without writing to any collection.
  // Exercise missing/deleted variants, explicit nulls, absent snapshot fields,
  // and independent snapshots on items sharing the same missing variant.
  const missingVariant = new ObjectId();
  const fixtures = [
    {
      _id: new ObjectId(),
      product_variant_id: missingVariant,
      unit_price: 125,
      quantity: 2,
      product_title_snapshot: "External A",
      sku_snapshot: "A",
      image_snapshot: "image-a",
      selected_attributes_snapshot: [{ name: "Size", value: "M" }],
    },
    {
      _id: new ObjectId(),
      product_variant_id: missingVariant,
      unit_price: 95,
      quantity: 1,
      product_title_snapshot: "External B",
      sku_snapshot: "B",
      image_snapshot: "",
    },
    {
      _id: new ObjectId(),
      product_variant_id: null,
      unit_price: 0,
      product_title_snapshot: null,
      sku_snapshot: null,
      image_snapshot: null,
    },
    { _id: new ObjectId() },
  ];
  const legacyFixtures = await db
    .aggregate(
      [
        { $documents: fixtures },
        ...orderItemLookup.$lookup.pipeline.slice(0, -1),
      ],
      options,
    )
    .toArray();
  const fixtureOrders = [
    {
      items: fixtures.map(({ _id, product_variant_id }: any) => ({
        _id,
        product_variant_id,
      })),
    },
  ];
  if (
    !(await hydrateOrderItems(
      fixtureOrders,
      async (pipeline) =>
        db
          .aggregate([{ $documents: fixtures }, ...pipeline], options)
          .toArray() as any,
    ))
  )
    throw new Error("Fixture hydration failed");
  if (!isDeepStrictEqual(fixtureOrders[0].items, legacyFixtures))
    throw new Error("Snapshot fixture parity failed");
  console.log(
    JSON.stringify({ snapshotFixtures: fixtures.length, mismatches: 0 }),
  );
}

main()
  .catch((error) => {
    // Avoid connection URLs, document values or credentials in failure output.
    console.error(
      JSON.stringify({
        failed: true,
        errorType: error?.name,
        code: error?.code,
      }),
    );
    process.exitCode = 1;
  })
  .finally(() => client.close());
