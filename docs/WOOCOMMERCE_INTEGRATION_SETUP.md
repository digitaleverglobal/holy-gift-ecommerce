# WooCommerce integration setup

This application uses WooCommerce's application authentication endpoint to obtain per-store `read_write` REST API keys. At the owner's direction, the keys and webhook secrets are stored as raw strings in MongoDB. Incoming webhook bytes are stored exactly as received before parsing or processing.

> Security warning: a MongoDB read compromise exposes credentials that can modify connected WooCommerce stores. The secret fields remain excluded from normal Mongoose queries and serializers, but that is not encryption at rest.

Official references:

- [WooCommerce REST API authentication](https://developer.woocommerce.com/docs/apis/rest-api/authentication)
- [WooCommerce REST API overview](https://developer.woocommerce.com/docs/apis/rest-api/)
- [WooCommerce webhook API and delivery headers](https://developer.woocommerce.com/docs/apis/rest-api/v3/webhooks/)
- [BullMQ connections and producer/worker retry settings](https://docs.bullmq.io/guide/connections)
- [BullMQ retries and exponential backoff](https://docs.bullmq.io/guide/retrying-failing-jobs)
- [ioredis connection behavior](https://github.com/redis/ioredis)

## Runtime configuration

Set these values in the application deployment environment:

```dotenv
NEXT_PUBLIC_BASE_URL=https://commerce.example.com
INTEGRATION_PUBLIC_BASE_URL=https://commerce.example.com
INTEGRATION_WORKER_SECRET=<long-random-bearer-secret>
WOO_WEBHOOK_RAW_RETENTION_DAYS=30
REDIS_URL=rediss://user:password@queue-redis.example.com:6379
INTEGRATION_WORKER_CONCURRENCY=5
```

Generate the worker secret independently. For example, `openssl rand -hex 32` creates a suitable value. Do not commit it.

`NEXT_PUBLIC_BASE_URL` is the browser-facing application origin and is used for the post-authorization return page. `INTEGRATION_PUBLIC_BASE_URL` is the public HTTPS origin that WooCommerce can reach for server-to-server callbacks and webhook delivery. In production they normally have the same value. The application builds these URLs from them:

- callback from `INTEGRATION_PUBLIC_BASE_URL`: `/api/integrations/woocommerce/auth/callback`
- user return page from `NEXT_PUBLIC_BASE_URL`: `/admin/integrations/woocommerce/return`
- store-specific webhook receiver from `INTEGRATION_PUBLIC_BASE_URL`: `/api/integrations/woocommerce/webhooks/{publicStoreKey}`

WooCommerce requires the callback URL to use HTTPS and its server must be able to reach it. For local development, keep the browser return on localhost and expose port 3000 with an HTTPS tunnel:

```bash
pnpm dev
pnpm ngrok
```

Then copy the HTTPS forwarding origin printed by ngrok into `.env.local` and restart the application:

```dotenv
NEXT_PUBLIC_BASE_URL=http://localhost:3000
INTEGRATION_PUBLIC_BASE_URL=https://your-current-tunnel.ngrok-free.app
```

The tunnel must remain running while authorizing the store and while testing WooCommerce webhooks. A new ephemeral tunnel URL requires updating the environment variable and reconnecting the store so its webhook delivery URLs are refreshed.

`REDIS_URL` is shared by BullMQ and the disposable application cache. Configure the Redis server with `maxmemory-policy=noeviction`, use Redis 6.2 or newer, and enable persistence. Use a different Redis URL for each deployed environment; the application uses one stable queue namespace so the web process and standalone worker always agree.

## BullMQ worker

Connection validation, webhook registration, initial imports, reconciliation, and webhook processing run in BullMQ. Deploy this command as a separate, long-lived process alongside the Next.js application:

```bash
pnpm worker:integrations
```

Run at least one worker replica and scale horizontally when needed; each worker uses `INTEGRATION_WORKER_CONCURRENCY` with a safe range of 1–20. On startup and every 15 seconds, a worker publishes pending Mongo outbox records to BullMQ. BullMQ handles priorities, eight attempts, exponential backoff, job locks, and stalled recovery.

The existing Docker image contains the worker source and production `tsx` runtime. Deploy a second service from the same image with its command overridden to `pnpm worker:integrations`; do not replace the web service's normal `pnpm start` command.

`POST /api/internal/integrations/jobs/process?limit=100` remains an authenticated recovery hook that only dispatches pending outbox records into BullMQ; it does not execute integration work inside the HTTP request. Keep `INTEGRATION_WORKER_SECRET` private.

The Next.js process does not execute integration jobs. In development, keep the worker running in a second terminal for the entire time stores are connecting or webhooks are being processed:

```powershell
pnpm.cmd worker:integrations
```

Use `pnpm.cmd` on Windows when PowerShell execution policy blocks the `pnpm.ps1` shim. A store remaining in `syncing` with a queued validation job and `attempt_count: 0` means no worker has consumed the job.

Worker, queue, Woo API, webhook-registration, catalog-page, and inbound-webhook logs are emitted as single-line JSON prefixed with `[commerce-integrations]`. Logs include store/job/event IDs and timings, but never credentials, webhook secrets, authorization payloads, or raw webhook bodies.

The producer connection fails quickly when Redis is unavailable. The webhook/callback remains durable because MongoDB stores the event and pending outbox before publication; a worker publishes it after Redis recovers. Queue payloads contain only the Mongo `IntegrationJob` ID.

## Database requirements

Use MongoDB as a replica set (MongoDB Atlas satisfies this) because order import uses transactions to commit the canonical order and its line items together. Allow Mongoose to build the new unique and TTL indexes during deployment, or create them through the normal migration/index-management process if automatic index creation is disabled.

Raw webhook payloads expire after `WOO_WEBHOOK_RAW_RETENTION_DAYS` through a TTL index; the default is 30 days. Increase the value if audit policy requires longer retention. Authorized staff can download the exact stored bytes from `/api/admin/integration-events/{eventId}/raw` and validate them against the returned `X-Content-SHA256` header.

## First connection check

1. Open `/admin/settings/commerce`, enter the HTTPS WordPress URL, and select **Connect WooCommerce**.
2. Approve the generated `read_write` keys in WooCommerce.
3. Confirm the store progresses from `connecting` to `active` after the worker runs.
4. Confirm six owned webhooks exist: order and product `created`, `updated`, and `deleted`.
5. Confirm the product last-sync timestamp appears; order last-sync remains empty until an order webhook is processed.
6. Create a new WooCommerce order after connection and verify it appears in the central order table with its source store and separate Woo status.

WooCommerce orders are webhook-only. The application never lists or fetches Woo orders for ingestion, initial sync, manual sync, scheduled reconciliation, or webhook enrichment. `order.created` creates the canonical order directly from the exact payload stored with the verified webhook event. `order.updated` only updates an order that was previously created centrally; an update for an unknown Woo order is acknowledged and ignored. The importer also rejects any create payload whose order creation time predates the store's `connected_at` boundary.

## Removing a connected store

Use **Remove store** on `/admin/settings/commerce`. The application stops integration work, removes its WooCommerce webhooks where possible, and deletes all local store credentials, catalog records, mappings, webhook records, events, jobs, checkpoints, and external customer identities. Historical canonical orders are not deleted. Order items retain their product title, SKU, image, selected attributes, quantity, and price snapshots, while their deleted WooCommerce-variation reference is unset. WooCommerce does not expose revocation of the generated REST key through this integration flow, so revoke the **Holy Gift Commerce** key manually under WooCommerce > Settings > Advanced > REST API after removal.

WooCommerce disables a webhook after repeated unsuccessful deliveries, so alert on stale `last_webhook_at`, failed jobs, rejected signatures, and webhook records that move away from `active`.
