# Reconnect a store

In **Connected stores → Actions → Reconnect store**, confirm the modal and
approve access on Shopify or WooCommerce. Shopify authorization also allows
reinstalling an uninstalled app. WooCommerce authorization issues replacement
credentials. Completing authorization starts the existing integration worker
pipeline: validate access, register webhooks, and synchronize products.

Reconnect uses the platform's existing `POST /api/admin/connected-stores/{platform}/connect`
endpoint with `store_url` and `reconnect_store_id`. The ID must match the stored
platform and normalized URL. Ordinary connection requests still reject an
already connected store.

The store ID, display name, webhook key, historical orders, and product mappings
are retained. Order processing is enabled. Product synchronization retains each
product's existing activation setting. Reconnect does not backfill missed orders.

Webhook registration reads all pages of remote subscriptions. It updates matching
subscriptions to the current `INTEGRATION_PUBLIC_BASE_URL` (falling back to
`NEXT_PUBLIC_BASE_URL`), reactivates WooCommerce webhooks, and creates missing
subscriptions. A local subscription ID or the stable per-store callback path
identifies existing subscriptions; matching a topic alone is insufficient.
Missing local webhook records are recreated. Callback completion marks local
webhooks as needing verification so old records cannot prematurely make the
connection appear healthy.

The web process and integration worker must load the current environment and the
worker must be running. Authorization still requires a valid Shopify app
configuration or functioning WooCommerce installation; reconnect cannot recreate
a deleted developer app or repair the external store's server. Abandoned
reconnections become an authorization error after the existing timeout.

## Verification

Run `node --test scripts/verify-store-reconnect.cjs`. These isolated regression
checks exercise the actual connection handlers and webhook registration functions
with persistence and API doubles. They do not modify live stores.

For a live acceptance check, reconnect a test store after disabling/removing a
webhook or changing the callback origin. Complete authorization, wait for the
connection to become active, check the repaired subscriptions, and create a new
order with active synced products. Existing order IDs should remain unchanged.

API references: [Shopify subscription updates](https://shopify.dev/docs/api/admin-graphql/latest/mutations/webhooksubscriptionupdate)
and [WooCommerce webhook management](https://developer.woocommerce.com/docs/apis/rest-api/v2/webhooks/).
