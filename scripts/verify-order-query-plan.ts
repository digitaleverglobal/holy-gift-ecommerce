/**
 * Read-only differential check of the order table query against the
 * configured DB. Never writes documents or indexes.
 *
 * For a set of filters it runs the OLD shape (search joins every order to its
 * customer; count + page inside one $facet) and the NEW shape (customers
 * resolved first; count and page as separate queries) and checks:
 *   - both return the same total and the same page of order ids
 *   - how many documents MongoDB examined for each (explain executionStats)
 *
 * Usage: pnpm exec tsx scripts/verify-order-query-plan.ts
 */
import { config } from "dotenv";
import { MongoClient } from "mongodb";
import { isDeepStrictEqual } from "node:util";
import { performance } from "node:perf_hooks";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
const client = new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 2 });
const options = { maxTimeMS: 60000 };
const PAGE = { $sort: { createdAt: -1, _id: -1 } };

// Sums every docsExamined counter in an explain tree (one per stage/branch)
function docsExamined(node: any): number {
  if (!node || typeof node !== "object") return 0;
  let total = 0;
  for (const [key, value] of Object.entries(node)) {
    if (key === "totalDocsExamined" || key === "docsExamined") {
      total += Number(value) || 0;
    } else if (typeof value === "object") {
      total += docsExamined(value);
    }
  }
  return total;
}

async function main() {
  // Dynamic import: the pipeline module pulls in the model registry, which
  // reads env at load time — after dotenv above.
  const {
    buildOrderFilterStages,
    buildCustomerSearchFilter,
    SEARCH_CUSTOMER_LIMIT,
  } = await import(
    "../src/features/admin/order-management/orders/server/orderFilterPipeline"
  );
  const { splitFacetPipeline } = await import(
    "../src/features/admin/order-management/orders/server/summaryOrders"
  );

  await client.connect();
  const db = client.db();
  const orders = db.collection("orders");
  const customers = db.collection("customers");

  // Real search terms taken from the data
  const sampleCustomer: any = await customers.findOne(
    { phone: { $type: "string", $ne: "" }, name: { $type: "string", $ne: "" } },
    { projection: { phone: 1, name: 1 } },
  );
  const sampleOrder: any = await orders.findOne(
    { invoice_id: { $type: "string" } },
    { sort: { createdAt: -1 }, projection: { invoice_id: 1 } },
  );
  const phoneDigits = String(sampleCustomer?.phone || "").replace(/\D/g, "");
  const cases: Record<string, string>[] = [
    {},
    { ref: "pending" },
    { ref: "delivered", limit: "50", page: "2" },
    { query: phoneDigits.slice(-6) },
    { query: `+880${phoneDigits.replace(/^880|^0/, "")}` },
    { query: String(sampleCustomer?.name || "").split(" ")[0] },
    { query: String(sampleOrder?.invoice_id || "").slice(-4) },
    { query: "zzz-no-such-customer" },
  ];

  let failures = 0;
  for (const params of cases) {
    const limit = Number(params.limit) || 10;
    const skip = ((Number(params.page) || 1) - 1) * limit;
    const pageStages = [PAGE, { $skip: skip }, { $limit: limit }, { $project: { _id: 1 } }];
    const facet = {
      $facet: { metadata: [{ $count: "total" }], data: pageStages },
    };

    // OLD: join-then-regex search, executed as one $facet
    const oldPipeline = [...buildOrderFilterStages(params).stages, facet];

    // NEW: customers first, then two plain queries
    const searchCustomerIds = params.query
      ? (
          await customers
            .find(buildCustomerSearchFilter(params.query), {
              projection: { _id: 1 },
              limit: SEARCH_CUSTOMER_LIMIT,
              ...options,
            })
            .toArray()
        ).map((c) => c._id)
      : undefined;
    const newStages = buildOrderFilterStages(params, { searchCustomerIds }).stages;
    const { countPipeline, dataPipeline } = splitFacetPipeline([...newStages, facet]);

    let started = performance.now();
    const [oldResult] = await orders.aggregate(oldPipeline, options).toArray();
    const oldMs = performance.now() - started;
    started = performance.now();
    const [newCount, newData] = await Promise.all([
      orders.aggregate(countPipeline, options).toArray(),
      orders.aggregate(dataPipeline, options).toArray(),
    ]);
    const newMs = performance.now() - started;

    const oldTotal = oldResult?.metadata?.[0]?.total || 0;
    const newTotal = newCount[0]?.total || 0;
    const oldIds = (oldResult?.data || []).map((o: any) => String(o._id));
    const newIds = newData.map((o: any) => String(o._id));
    const same = oldTotal === newTotal && isDeepStrictEqual(oldIds, newIds);
    if (!same) failures++;

    const oldExamined = docsExamined(
      await orders.aggregate(oldPipeline, options).explain("executionStats"),
    );
    const newExamined = docsExamined(
      await orders.aggregate(dataPipeline, options).explain("executionStats"),
    );

    console.log(
      JSON.stringify({
        params,
        same,
        total: { old: oldTotal, new: newTotal },
        pageRows: newIds.length,
        searchCustomers: searchCustomerIds?.length,
        pageDocsExamined: { old: oldExamined, new: newExamined },
        ms: { old: Math.round(oldMs), new: Math.round(newMs) },
      }),
    );
  }

  console.log(failures ? `❌ ${failures} case(s) differ` : "✅ all cases identical");
  process.exitCode = failures ? 1 : 0;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.close());
