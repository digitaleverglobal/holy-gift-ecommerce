// Isolated route tests: no network, production database, or application session.
// Run: node --test scripts/verify-external-api.cjs
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");

function harness() {
  const records = [];
  const state = {
    session: null,
    reads: 0,
    safeMode: false,
    employees: [],
    performance: [],
    pipelines: [],
  };
  const cache = new Map();
  const stubs = {
    "next-auth/jwt": {
      getToken: async () =>
        state.session ? { user: state.session.user } : null,
    },
    "@/config": { env: { NEXTAUTH_SECRET: "test-only" } },
    "@/database/db": { connectToDatabase: async () => {} },
    "@/lib/authOptions": { getServerAuthSession: async () => state.session },
    "@/features/admin/api-settings/schema/apiSecret.schema": {
      ApiSecretModel: {
        create: async (record) => {
          const saved = {
            ...record,
            _id: String(records.length + 1).padStart(24, "0"),
            createdAt: new Date(),
          };
          records.push(saved);
          return saved;
        },
        find: () => ({
          select: () => ({
            sort: () => ({
              lean: async () =>
                records.map(({ _id, preview, createdAt, encryptedSecret }) => ({
                  _id,
                  preview,
                  createdAt,
                  encryptedSecret,
                })),
            }),
          }),
        }),
        findById: (id) => ({
          select: () => ({
            lean: async () => records.find((record) => record._id === id),
          }),
        }),
        deleteOne: async ({ _id }) => {
          const index = records.findIndex((record) => record._id === _id);
          if (index < 0) return { deletedCount: 0 };
          records.splice(index, 1);
          return { deletedCount: 1 };
        },
        exists: async ({ secretHash }) =>
          records.some((record) => record.secretHash === secretHash),
      },
    },
    "@/lib/security/safeModeCheck": {
      isSafeModeActive: async () => state.safeMode,
    },
    "@/database/models": {
      ensureModelsRegistered: async () => {},
      AdminModel: {
        find: (filter) => ({
          select: async () => {
            state.employeeFilter = filter;
            return state.employees.filter(
              (employee) =>
                !filter.$or ||
                filter.$or.some((condition) =>
                  Object.entries(condition).some(([field, regex]) =>
                    regex.test(employee[field] || ""),
                  ),
                ),
            );
          },
        }),
      },
      OrderModel: {
        aggregate: async (pipeline) => {
          state.pipelines.push(pipeline);
          return state.performance;
        },
      },
    },
    "@/features/external-api/v1/customers/getCustomerHistory": {
      getCustomerHistory: async (params) => {
        state.reads++;
        return {
          customers: [],
          pagination: { page: Number(params.get("page") || 1) },
        };
      },
    },
  };
  function load(filename) {
    const absolute = path.join(root, filename);
    if (cache.has(absolute)) return cache.get(absolute);
    const compiled = ts.transpileModule(fs.readFileSync(absolute, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
    }).outputText;
    const module = { exports: {} };
    cache.set(absolute, module.exports);
    function resolve(specifier) {
      if (stubs[specifier]) return stubs[specifier];
      if (specifier.startsWith("@/"))
        return load(`src/${specifier.slice(2)}.ts`);
      if (specifier.startsWith(".")) {
        const target = path.resolve(path.dirname(absolute), `${specifier}.ts`);
        const alias =
          "@/" +
          path.relative(path.join(root, "src"), target).replace(/\.ts$/, "");
        if (stubs[alias]) return stubs[alias];
        return load(path.relative(root, target));
      }
      return require(specifier);
    }
    new Function("require", "module", "exports", compiled)(
      resolve,
      module,
      module.exports,
    );
    return module.exports;
  }
  return { load, state, records, stubs };
}
function request(secret, query = "") {
  return {
    headers: new Headers(secret ? { Authorization: `Bearer ${secret}` } : {}),
    nextUrl: new URL(`http://localhost/api?${query}`),
  };
}

test("only Super Admin generates secrets; multiple hashed secrets remain independently valid", async () => {
  const { load, state, records } = harness();
  const management = load("src/app/api/admin/settings/api-secrets/route.ts");
  for (const role of [undefined, "admin", "customer", "masteradmin"]) {
    state.session = role ? { user: { _id: "admin-id", role } } : null;
    assert.equal((await management.POST()).status, 403);
  }
  assert.equal(records.length, 0);
  state.session = { user: { _id: "super-admin-id", role: "superadmin" } };
  const secrets = [];
  for (let i = 0; i < 2; i++) {
    const response = await management.POST();
    assert.equal(response.status, 201);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    secrets.push((await response.json()).data.secret);
  }
  assert.notEqual(secrets[0], secrets[1]);
  assert.ok(
    records.every(
      (record) =>
        !("secret" in record) &&
        record.secretHash.length === 64 &&
        record.createdBy === "super-admin-id",
    ),
  );
  state.session = null;
  for (const route of ["customers/history", "agents/performance"]) {
    const { GET } = load(`src/app/api/v1/${route}/route.ts`);
    for (const secret of secrets)
      assert.equal((await GET(request(secret))).status, 200);
    for (const secret of [undefined, "invalid", `hg_${"0".repeat(64)}`]) {
      assert.equal((await GET(request(secret))).status, 401);
    }
    // An ordinary application session never substitutes for an API secret.
    state.session = { user: { role: "superadmin" } };
    assert.equal((await GET(request())).status, 401);
    state.session = null;
  }
});

test("missing secrets are rejected before accessing customer data; query parameters are forwarded", async () => {
  const { load, state } = harness();
  const { GET } = load("src/app/api/v1/customers/history/route.ts");
  await GET(request());
  assert.equal(state.reads, 0);
  state.session = { user: { _id: "admin", role: "superadmin" } };
  const generated = await load(
    "src/app/api/admin/settings/api-secrets/route.ts",
  ).POST();
  const secret = (await generated.json()).data.secret;
  const response = await GET(request(secret, "page=3&search=017"));
  assert.equal((await response.json()).data.pagination.page, 3);
  assert.equal(state.reads, 1);
});

test("external agent report retains filtering, sorting, rounding, pagination and safe mode", async () => {
  const { load, state } = harness();
  state.employees = [
    { _id: "a", name: "Alpha", role: "admin" },
    { _id: "b", name: "Beta", role: "admin" },
  ];
  state.performance = [
    {
      _id: "a",
      totalAssigned: 3,
      completedOrders: 1,
      performancePercentage: 100 / 3,
    },
  ];
  const { getAgentPerformance: getEmployeePerformance } = load(
    "src/features/external-api/v1/agents/getAgentPerformance.ts",
  );
  const data = await getEmployeePerformance(
    new URLSearchParams(
      "performanceRange=30-40&limit=1&startDate=2026-08-01&endDate=2026-08-31",
    ),
  );
  assert.equal(data.employees.length, 1);
  assert.equal(data.employees[0].performancePercentage, 33.33);
  assert.equal(data.pagination.total, 1);
  assert.equal(state.pipelines[0][0].$match.createdAt.$lte.getHours(), 23);
  assert.deepEqual(state.pipelines[0][1].$group.completedOrders.$sum.$cond[0], {
    $eq: ["$order_status", "completed"],
  });
  const sorted = await getEmployeePerformance(
    new URLSearchParams("sort=name&order=desc&limit=1&page=2"),
  );
  assert.equal(sorted.employees[0].employee.name, "Alpha");
  state.safeMode = true;
  assert.deepEqual(await getEmployeePerformance(new URLSearchParams()), []);
});

test("customer v1 preserves its table response contract", async () => {
  const { load, state, stubs } = harness();
  delete stubs["@/features/external-api/v1/customers/getCustomerHistory"];
  stubs["./customerAnalytics"] = {
    customerAnalyticsQuerySchema: {
      parse: (params) => ({ page: 1, limit: 10, ...params }),
    },
    queryCustomerAnalytics: async () => [
      {
        metadata: [{ total: 1 }],
        data: [
          {
            _id: "customer",
            name: "Customer",
            phone: "01700000000",
            status: "active",
            total_orders: 1,
            delivered_orders: 1,
            total_order_amount: 200,
            orders: [
              {
                createdAt: new Date("2026-08-01"),
                shipping_address: "Delivery address",
                order_status: "completed",
                items: [
                  {
                    quantity: 2,
                    unit_price: 100,
                    product_title_snapshot: "External item",
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
  state.session = { user: { _id: "admin", role: "superadmin" } };
  const generated = await load(
    "src/app/api/admin/settings/api-secrets/route.ts",
  ).POST();
  const secret = (await generated.json()).data.secret;
  state.session = null;
  const external = await load("src/app/api/v1/customers/history/route.ts").GET(
    request(secret),
  );
  const actual = (await external.json()).data;
  assert.deepEqual(actual.pagination, {
    page: 1,
    limit: 10,
    total: 1,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  assert.equal(actual.customers[0].orders.completed, 1);
  assert.equal(actual.customers[0].total_order_amount, 200);
  assert.equal(actual.customers[0].customer_info.address, "Delivery address");
  assert.equal(actual.customers[0].ordered_products[0].quantity, 2);
});

test("agent endpoint preserves its response contract without a session", async () => {
  const { load, state } = harness();
  state.employees = [{ _id: "agent", name: "Agent", role: "admin" }];
  state.performance = [
    {
      _id: "agent",
      totalAssigned: 4,
      completedOrders: 3,
      performancePercentage: 75,
    },
  ];
  state.session = { user: { _id: "superadmin", role: "superadmin" } };
  const generated = await load(
    "src/app/api/admin/settings/api-secrets/route.ts",
  ).POST();
  const secret = (await generated.json()).data.secret;
  const internalRoute = load("src/app/api/admin/employee-performance/route.ts");

  state.session = null;
  const external = await load("src/app/api/v1/agents/performance/route.ts").GET(
    request(secret, "limit=100&sort=name"),
  );
  const data = (await external.json()).data;
  assert.equal(data.employees[0].performancePercentage, 75);
  assert.equal(data.employees[0].totalAssigned, 4);
  assert.equal(data.employees[0].completedOrders, 3);
  assert.equal(data.pagination.limit, 100);
  assert.equal((await internalRoute.GET(request(secret))).status, 401);
});

test("agent search filters name, email and phone before pagination", async () => {
  const { load, state } = harness();
  state.employees = [
    {
      _id: "a",
      name: "Agent Alpha",
      email: "alpha@example.com",
      phone: "+8801700000001",
    },
    {
      _id: "b",
      name: "Agent Beta",
      email: "beta@example.com",
      phone: "+8801700000002",
    },
    {
      _id: "c",
      name: "Other",
      email: "other@example.com",
      phone: "01900000000",
    },
  ];
  const { getAgentPerformance } = load(
    "src/features/external-api/v1/agents/getAgentPerformance.ts",
  );
  const first = await getAgentPerformance(
    new URLSearchParams("search=AGENT&sort=name&order=asc&page=1&limit=1"),
  );
  const second = await getAgentPerformance(
    new URLSearchParams("search=AGENT&sort=name&order=asc&page=2&limit=1"),
  );
  assert.equal(first.employees[0]._id, "a");
  assert.equal(second.employees[0]._id, "b");
  assert.equal(first.pagination.total, 2);
  assert.equal(first.pagination.hasNext, true);
  assert.equal(second.pagination.hasPrev, true);
  for (const search of ["alpha@example.com", "+8801700000001"]) {
    const result = await getAgentPerformance(new URLSearchParams({ search }));
    assert.equal(result.employees.length, 1);
    assert.equal(result.employees[0]._id, "a");
  }
  assert.equal(
    (await getAgentPerformance(new URLSearchParams({ search: ".*" })))
      .pagination.total,
    0,
  );
  assert.equal(
    (
      await getAgentPerformance(
        new URLSearchParams("search=Agent&page=5&limit=1"),
      )
    ).employees.length,
    0,
  );
  for (const params of [
    "page=0",
    "page=1.5",
    "limit=0",
    "limit=101",
    "limit=2.5",
  ]) {
    await assert.rejects(() =>
      getAgentPerformance(new URLSearchParams(params)),
    );
  }
});

test("customer v1 owns search validation and pagination", () => {
  const { load, stubs } = harness();
  stubs["@/features/admin/customer/schema/customerSchema"] = {
    CustomerModel: {},
  };
  const { customerAnalyticsQuerySchema, buildCustomerAnalyticsPipeline } = load(
    "src/features/external-api/v1/customers/customerAnalytics.ts",
  );
  const query = customerAnalyticsQuerySchema.parse({
    search: "+88017",
    page: 2,
    limit: 5,
  });
  const pipeline = buildCustomerAnalyticsPipeline(query);
  const conditions = pipeline[0].$match.$and[0].$or;
  assert.equal(
    conditions.find((c) => c.phone).phone.test("+8801700000000"),
    true,
  );
  assert.equal(
    conditions.find((c) => c.phone).phone.test("8801700000000"),
    false,
  );
  const facet = pipeline.find((stage) => stage.$facet).$facet;
  assert.deepEqual(facet.data.slice(0, 2), [{ $skip: 5 }, { $limit: 5 }]);
  assert.deepEqual(facet.metadata, [{ $count: "total" }]);
  for (const params of [
    { page: 0 },
    { page: 1.5 },
    { limit: 0 },
    { limit: 101 },
  ]) {
    assert.equal(customerAnalyticsQuerySchema.safeParse(params).success, false);
  }
});

test("v1 implementations have no dependencies on admin customer or performance services", () => {
  const files = [
    "src/app/api/v1/customers/history/route.ts",
    "src/app/api/v1/agents/performance/route.ts",
    ...[
      "getCustomerHistory.ts",
      "customerAnalytics.ts",
      "formatCustomerAnalytics.ts",
    ].map((file) => `src/features/external-api/v1/customers/${file}`),
    "src/features/external-api/v1/agents/getAgentPerformance.ts",
  ];
  for (const file of files) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(root, file), "utf8"),
      /features\/admin\/(?:customers|employee-performance)\//,
    );
  }
});

test("saved secrets list survives a new session and deletion revokes only that secret", async () => {
  const { load, state, records } = harness();
  const collection = load("src/app/api/admin/settings/api-secrets/route.ts");
  const { DELETE } = load(
    "src/app/api/admin/settings/api-secrets/[id]/route.ts",
  );
  const context = (id) => ({ params: Promise.resolve({ id }) });
  for (const role of [undefined, "admin", "masteradmin", "customer"]) {
    state.session = role ? { user: { _id: "admin", role } } : null;
    assert.equal((await collection.GET()).status, 403);
    assert.equal(
      (await DELETE(request(), context("0".repeat(24)))).status,
      403,
    );
  }
  state.session = { user: { _id: "admin", role: "superadmin" } };
  const first = (await (await collection.POST()).json()).data;
  const second = (await (await collection.POST()).json()).data;
  // Old rows, created before previews were introduced, remain listable/deletable.
  delete records[0].preview;
  state.session = { user: { _id: "another-superadmin", role: "superadmin" } };
  const listedResponse = await collection.GET();
  assert.equal(listedResponse.headers.get("Cache-Control"), "no-store");
  const listed = (await listedResponse.json()).data.secrets;
  assert.equal(listed.length, 2);
  assert.equal(listed[0]._id, first._id);
  assert.ok(listed[1].preview);
  assert.ok(listed.every((record) => !record.secret && !record.secretHash));
  assert.equal((await DELETE(request(), context("invalid"))).status, 400);
  assert.equal((await DELETE(request(), context(first._id))).status, 200);
  assert.equal((await DELETE(request(), context(first._id))).status, 404);
  assert.equal((await (await collection.GET()).json()).data.secrets.length, 1);
  state.session = null;
  for (const endpoint of ["customers/history", "agents/performance"]) {
    const { GET } = load(`src/app/api/v1/${endpoint}/route.ts`);
    assert.equal((await GET(request(first.secret))).status, 401);
    assert.equal((await GET(request(second.secret))).status, 200);
  }
});

test("encrypted secrets can be revealed only by Super Admin and are excluded from lists", async () => {
  const { load, state, records } = harness();
  const collection = load("src/app/api/admin/settings/api-secrets/route.ts");
  const item = load("src/app/api/admin/settings/api-secrets/[id]/route.ts");
  state.session = { user: { _id: "admin", role: "superadmin" } };
  const generated = (await (await collection.POST()).json()).data;
  const context = { params: Promise.resolve({ id: generated._id }) };
  assert.ok(records[0].encryptedSecret);
  assert.ok(!records[0].encryptedSecret.includes(generated.secret));
  const listed = (await (await collection.GET()).json()).data.secrets[0];
  assert.equal(listed.canReveal, true);
  assert.match(listed.preview, /^hg_\*{8}[a-f0-9]{4}$/);
  assert.ok(!listed.secret && !listed.secretHash && !listed.encryptedSecret);
  for (const role of [undefined, "admin", "masteradmin", "customer"]) {
    state.session = role ? { user: { role } } : null;
    assert.equal((await item.GET(request(), context)).status, 403);
  }
  state.session = { user: { role: "superadmin" } };
  const revealed = await item.GET(request(), context);
  assert.equal(revealed.headers.get("Cache-Control"), "no-store");
  assert.equal((await revealed.json()).data.secret, generated.secret);
  delete records[0].encryptedSecret;
  assert.equal((await item.GET(request(), context)).status, 404);
  assert.equal(
    (await (await collection.GET()).json()).data.secrets[0].canReveal,
    false,
  );
  await item.DELETE(request(), context);
  assert.equal((await item.GET(request(), context)).status, 404);
});

test("encryption uses distinct IVs and rejects modified ciphertext", () => {
  const { load } = harness();
  const { encryptApiSecret, decryptApiSecret } = load(
    "src/features/admin/api-settings/server/apiSecretEncryption.ts",
  );
  const first = encryptApiSecret("test secret");
  const second = encryptApiSecret("test secret");
  assert.notEqual(first, second);
  assert.equal(decryptApiSecret(first), "test secret");
  const parts = first.split(":");
  const ciphertext = Buffer.from(parts[3], "base64");
  ciphertext[0] ^= 1;
  parts[3] = ciphertext.toString("base64");
  assert.throws(() => decryptApiSecret(parts.join(":")));
});

test("masked list always retains the actual last four characters when recoverable", async () => {
  const { load, state, records } = harness();
  state.session = { user: { _id: "admin", role: "superadmin" } };
  const route = load("src/app/api/admin/settings/api-secrets/route.ts");
  const generated = (await (await route.POST()).json()).data;
  const expected = `hg_********${generated.secret.slice(-4)}`;
  assert.equal(
    (await (await route.GET()).json()).data.secrets[0].preview,
    expected,
  );
  delete records[0].preview;
  assert.equal(
    (await (await route.GET()).json()).data.secrets[0].preview,
    expected,
  );
  delete records[0].encryptedSecret;
  assert.equal(
    (await (await route.GET()).json()).data.secrets[0].preview,
    undefined,
  );
});

test("hot-reloaded hash-only schema retains previews and encrypted values for new keys", () => {
  const mongoose = require("mongoose");
  const { load, stubs } = harness();
  delete stubs["@/features/admin/api-settings/schema/apiSecret.schema"];
  mongoose.deleteModel(/ApiSecret/);
  mongoose.model(
    "ApiSecret",
    new mongoose.Schema({
      secretHash: String,
      createdBy: mongoose.Schema.Types.ObjectId,
    }),
  );
  try {
    const { ApiSecretModel } = load(
      "src/features/admin/api-settings/schema/apiSecret.schema.ts",
    );
    const doc = new ApiSecretModel({
      secretHash: "hash",
      preview: "hg_********abcd",
      encryptedSecret: "encrypted",
    });
    const stored = doc.toObject();
    assert.equal(stored.preview, "hg_********abcd");
    assert.equal(stored.encryptedSecret, "encrypted");
  } finally {
    mongoose.deleteModel("ApiSecret");
  }
});
