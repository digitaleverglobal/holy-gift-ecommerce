const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { test } = require('node:test');

// Load the actual handlers with isolated persistence/API doubles. No live stores
// or credentials are touched by these regression checks.
function load(file, mocks = {}) {
  const code = ts.transpileModule(fs.readFileSync(path.resolve(file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', code)((name) => {
    if (name === 'server-only') return {};
    if (name in mocks) return mocks[name];
    if (name.startsWith('@/')) throw new Error(`Unmocked dependency: ${name}`);
    return require(name);
  }, module, module.exports);
  return module.exports;
}
const identity = load('src/integrations/core/webhookIdentity.ts');
const storeId = '6a9d9323896c44e5ea8eef22';
const origin = 'https://current.example.com';
const key = 'stable-store-key';
const projection = (value) => ({ select: () => projection(value), lean: async () => value, then: (resolve, reject) => Promise.resolve(value).then(resolve, reject) });

function connectHarness(platform, { role = 'admin', exists = true } = {}) {
  let saved = 0;
  let attempts = 0;
  const store = {
    _id: { toString: () => storeId }, platform, normalized_url: 'https://store.example.com',
    display_name: 'Original store', public_webhook_key: key, status: 'active',
    async save() { saved++; },
  };
  const handler = load(`src/app/api/admin/connected-stores/${platform}/connect/route.ts`, {
    '@/database/db': { connectToDatabase: async () => {} },
    '@/features/admin/integrations/schema/connectedStore.schema': { ConnectedStoreModel: { findOne: () => projection(exists ? store : null) } },
    '@/features/admin/integrations/schema/storeConnectionAttempt.schema': { StoreConnectionAttemptModel: {
      updateMany: async () => {}, create: async () => { attempts++; },
    } },
    '@/features/admin/integrations/schema/storeCredential.schema': { StoreCredentialModel: { findOne: () => projection({ scopes: ['read_orders'] }) } },
    '@/features/admin/integrations/storeCache': { invalidateConnectedStoresCache: async () => {} },
    '@/integrations/core/hash': { sha256: () => 'hash' },
    '@/integrations/core/publicIntegrationOrigin': { getPublicIntegrationOrigin: () => origin },
    '@/integrations/shopify/config': { SHOPIFY_API_VERSION: '2026-07', SHOPIFY_SCOPES: ['read_orders'], shopifyAppConfig: () => ({ clientId: 'app-id' }) },
    '@/integrations/shopify/safeShopDomain': { normalizeShopifyDomain: () => 'example.myshopify.com' },
    '@/integrations/woocommerce/safeStoreUrl': { assertSafePublicStoreUrl: async (url) => url },
    '@/lib/authOptions': { getServerAuthSession: async () => role ? { user: { role, _id: storeId } } : null },
  });
  return { store, count: () => ({ saved, attempts }), post: (reconnectId = storeId) => handler.POST(new Request('https://panel.example.com/connect', {
    method: 'POST', body: JSON.stringify({ store_url: store.normalized_url, reconnect_store_id: reconnectId === null ? undefined : reconnectId }),
  })) };
}
process.env.NEXT_PUBLIC_BASE_URL = 'https://panel.example.com';
for (const platform of ['shopify', 'woocommerce']) {
  test(`${platform}: reconnect preserves identity and starts fresh authorization`, async () => {
    const h = connectHarness(platform);
    const response = await h.post();
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.data.connected_store_id, storeId);
    assert.ok(new URL(body.data.authorize_url).searchParams.get(platform === 'shopify' ? 'state' : 'user_id'));
    assert.equal(h.store.public_webhook_key, key);
    assert.equal(h.store.display_name, 'Original store');
    assert.equal(h.store.status, 'connecting');
    assert.equal(h.store.initial_sync.products, 'pending');
    assert.equal(h.store.is_active, true);
    assert.deepEqual(h.count(), { saved: 1, attempts: 1 });
  });
  test(`${platform}: ordinary connect still rejects an active store`, async () => {
    const h = connectHarness(platform);
    const response = await h.post(null);
    assert.equal(response.status, 409);
    assert.equal(h.count().saved, 0);
  });
  test(`${platform}: mismatched store and unauthorized users cannot reconnect`, async () => {
    for (const role of [null, 'customer']) {
      const h = connectHarness(platform, { role });
      assert.equal((await h.post()).status, 401);
      assert.equal(h.count().saved, 0);
    }
    const h = connectHarness(platform);
    assert.equal((await h.post('000000000000000000000001')).status, 404);
    assert.equal(h.count().saved, 0);
    assert.equal((await connectHarness(platform, { exists: false }).post()).status, 404);
  });
}

function webhookHarness(platform, scenario) {
  const writes = [];
  const calls = [];
  const topics = platform === 'shopify' ? ['ORDERS_CREATE', 'ORDERS_UPDATED', 'ORDERS_CANCELLED', 'PRODUCTS_CREATE', 'PRODUCTS_UPDATE', 'PRODUCTS_DELETE', 'APP_UNINSTALLED'] : ['order.created', 'order.updated', 'order.deleted', 'product.created', 'product.updated', 'product.deleted'];
  const callback = `${origin}/api/integrations/${platform}/webhooks/${key}`;
  const oldCallback = callback.replace(origin, 'https://old.example.com');
  const remote = scenario === 'missing' ? [] : topics.map((topic, i) => platform === 'shopify'
    ? { id: String(i + 1), topic, endpoint: { callbackUrl: scenario === 'healthy' ? callback : oldCallback } }
    : { id: i + 1, topic, name: `Holy Gift Commerce: ${topic}`, status: 'disabled', delivery_url: oldCallback });
  const local = (topic) => scenario === 'local-missing' ? null : { _id: topic, external_webhook_id: String(topics.indexOf(topic) + 1) };
  class Client {
    async request(query, variables) {
      if (query.includes('query ShopifyWebhooks')) return { webhookSubscriptions: { nodes: remote, pageInfo: { hasNextPage: false, endCursor: null } } };
      const update = query.includes('UpdateShopifyWebhook');
      calls.push(update ? 'update' : 'create');
      const topic = update ? remote.find((r) => r.id === variables.id).topic : variables.topic;
      return { [update ? 'webhookSubscriptionUpdate' : 'webhookSubscriptionCreate']: {
        webhookSubscription: { id: String(topics.indexOf(topic) + 1), topic, endpoint: { callbackUrl: callback } },
        userErrors: scenario === 'error' ? [{ message: 'Access denied' }] : [],
      } };
    }
    async get() { return { data: remote, headers: new Headers() }; }
    async put(url, body) { calls.push('update'); return { data: { ...body, id: Number(url.split('/').pop()) } }; }
    async post(url, body) { calls.push('create'); return { data: { ...body, id: topics.indexOf(body.topic) + 1 } }; }
  }
  const module = load(`src/integrations/${platform}/webhookRegistration.ts`, {
    '@/integrations/core/webhookIdentity': identity,
    '@/features/admin/integrations/schema/connectedStore.schema': { ConnectedStoreModel: { findOne: () => projection({ _id: storeId, public_webhook_key: key }), findById: () => projection({ _id: storeId, public_webhook_key: key }) } },
    '@/features/admin/integrations/schema/storeWebhook.schema': { StoreWebhookModel: {
      findOne: async ({ topic }) => local(topic),
      findOneAndUpdate: async (filter, update) => { writes.push(update.$set); }, updateOne: async () => {},
    } },
    '@/integrations/core/publicIntegrationOrigin': { getPublicIntegrationOrigin: () => origin },
    '@/integrations/core/logger': { integrationLog: () => {} },
    './client': { ShopifyAdminClient: Client, WooCommerceClient: Client },
    './credentials': { loadWooCredentials: async () => ({}) },
  });
  return { writes, calls, topics, callback, run: () => (module.registerShopifyWebhooks || module.registerWooWebhooks)(storeId) };
}
for (const platform of ['shopify', 'woocommerce']) {
  for (const scenario of ['missing', 'stale', 'local-missing']) {
    test(`${platform}: repairs ${scenario} webhooks`, async () => {
      const h = webhookHarness(platform, scenario);
      await h.run();
      assert.equal(h.writes.length, h.topics.length);
      assert.ok(h.writes.every((record) => record.status === 'active' && record.delivery_url === h.callback));
      assert.ok(h.calls.every((call) => call === (scenario === 'missing' ? 'create' : 'update')));
    });
  }
}
test('Shopify: failed remote update does not mark the local webhook active', async () => {
  const h = webhookHarness('shopify', 'error');
  await assert.rejects(h.run, /Access denied/);
  assert.equal(h.writes.length, 0);
});
test('Shopify: healthy subscriptions are reused', async () => {
  const h = webhookHarness('shopify', 'healthy');
  await h.run();
  assert.equal(h.calls.length, 0);
  assert.equal(h.writes.length, h.topics.length);
});
test('webhook ownership does not cross store keys or accept malformed URLs', () => {
  assert.equal(identity.sameWebhookPath('https://old.test/webhooks/store-a', 'https://new.test/webhooks/store-a'), true);
  assert.equal(identity.sameWebhookPath('https://old.test/webhooks/store-b', 'https://new.test/webhooks/store-a'), false);
  assert.equal(identity.sameWebhookPath('invalid', 'https://new.test/webhooks/store-a'), false);
});
