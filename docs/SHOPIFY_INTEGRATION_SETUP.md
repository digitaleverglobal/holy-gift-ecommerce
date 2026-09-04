# Shopify Integration Setup

The Shopify connector uses the GraphQL Admin API version `2026-07`, expiring offline access tokens, shop-specific GraphQL webhook subscriptions, raw webhook event storage, and the existing BullMQ integration worker.

## Shopify app configuration

Create a Shopify app in the Dev Dashboard and configure this redirect URL:

```text
https://YOUR-PUBLIC-ORIGIN/api/integrations/shopify/auth/callback
```

Configure these access scopes:

```text
read_orders,read_customers,write_products
```

`write_products` includes product read access. Order/customer data access can also require Shopify protected-customer-data approval depending on the app distribution and store.

If this app will be distributed through the Shopify App Store, implement and configure Shopify's mandatory `customers/data_request`, `customers/redact`, and `shop/redact` compliance callbacks before review. Their erasure rules need an explicit legal-retention policy because this system deliberately preserves historical order snapshots; they are not ordinary shop-specific subscriptions and are not registered by the connector worker.

## Environment

```dotenv
NEXT_PUBLIC_BASE_URL=http://localhost:3000
INTEGRATION_PUBLIC_BASE_URL=https://YOUR-TUNNEL-OR-PRODUCTION-ORIGIN
SHOPIFY_API_KEY=your_shopify_client_id
SHOPIFY_API_SECRET=your_shopify_client_secret
REDIS_URL=redis://127.0.0.1:6379
```

The public integration origin must be HTTPS and must contain only the origin. Add the exact callback URL built from it to the Shopify app configuration. In production, `NEXT_PUBLIC_BASE_URL` and `INTEGRATION_PUBLIC_BASE_URL` normally use the same HTTPS origin.

## Run the application

Run the web application and the integration worker separately:

```powershell
pnpm.cmd dev
pnpm.cmd worker:integrations
```

Redis must be running before the worker starts.

## Connection lifecycle

1. Enter the permanent `store-name.myshopify.com` domain in Commerce integrations.
2. Shopify authorizes the requested scopes and returns an OAuth code.
3. The application validates OAuth state, timestamp, shop domain, and HMAC.
4. The code is exchanged for an expiring offline access token and refresh token.
5. The worker validates the shop through GraphQL.
6. The worker creates order, product, and app-uninstalled webhook subscriptions.
7. The worker pulls products and variants only. It never lists or imports historical Shopify orders.
8. The store becomes active after catalog synchronization completes.

## Order policy

- A Shopify order is created centrally only from an authenticated `orders/create` webhook.
- Every new central order starts at `pending`.
- Shopify financial, fulfillment, and derived order statuses remain in separate Shopify fields.
- Inactive stores acknowledge and retain webhook events but ignore order processing.
- Product webhooks continue for inactive stores.
- A new order containing an inactive/missing mirrored product is retained as an ignored integration event and is not inserted into the central order table.
- Unmapped variants create a canonical order marked `needs_review`; product title, variant, SKU, price, customer, and address snapshots keep the order intact.
- `orders/updated` and `orders/cancelled` update only orders already accepted from `orders/create`; they never backfill historical orders.

## Registered webhook topics

```text
ORDERS_CREATE
ORDERS_UPDATED
ORDERS_CANCELLED
PRODUCTS_CREATE
PRODUCTS_UPDATE
PRODUCTS_DELETE
APP_UNINSTALLED
```

Shopify signs the raw request body with the app client secret. The receiver verifies `X-Shopify-Hmac-Sha256`, the permanent shop domain, the registered local topic, and deduplicates with `X-Shopify-Webhook-Id` before queueing work.

## Official references

- [Shopify API versioning](https://shopify.dev/docs/api/usage/versioning)
- [Standalone/API-only app authentication](https://shopify.dev/docs/apps/build/authentication-authorization/authenticate-standalone-apps)
- [Expiring offline access tokens](https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/offline-access-tokens)
- [GraphQL Admin API](https://shopify.dev/docs/api/admin-graphql/2026-07)
- [Webhook subscriptions](https://shopify.dev/docs/apps/build/webhooks/subscribe)
- [Webhook delivery verification](https://shopify.dev/docs/apps/build/webhooks/verify-deliveries)
- [Mandatory privacy compliance webhooks](https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance)
