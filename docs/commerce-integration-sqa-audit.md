# Commerce Integration Senior SQA Audit

## Executive summary

**Current assessment:** Not production-ready for end-to-end order fulfillment.

The system implements store authorization, catalog mirroring, webhook ingestion,
product mapping, and inbound order creation reasonably well. However, the
lifecycle stops after importing an order. Fulfillment, cancellation, refunds,
inventory, and tracking are not synchronized back to Shopify or WooCommerce.

## Audit scope

The static audit covered:

- Shopify and WooCommerce authorization and credential storage
- Initial catalog and variant synchronization
- Webhook registration, verification, persistence, and processing
- Product and variant mapping
- Inbound order creation and updates
- Compatibility with the internal order model and status lifecycle
- Inventory, payments, refunds, returns, courier tracking, and fulfillment
- Queue reliability, retries, idempotency, and dead-letter handling
- Store removal, observability, privacy, permissions, and security boundaries

It did not include destructive live-store scenarios such as real fulfillment,
refund, uninstall, or webhook replay testing.

## Critical findings

### 1. Outbound fulfillment synchronization (implemented; configuration required)

> Implementation update: the two confirmed final-delivery triggers now enqueue
> the shared `order_fulfillment` BullMQ/outbox job. The worker reconciles and
> fulfills remaining Shopify fulfillment orders or moves the WooCommerce order
> to `completed`, including Steadfast tracking metadata where supported. A
> Shopify store must be reauthorized for the new fulfillment scopes, and
> `STEADFAST_WEBHOOK_BEARER_TOKEN` must be configured both in this application
> and in the Steadfast webhook settings before the webhook trigger is enabled.

The original audit found that internal order changes never created or updated
Shopify fulfillments or WooCommerce orders. The fulfillment path described
below has now been implemented through the MongoDB outbox and BullMQ worker.

The implementation now covers final full-order fulfillment. The following
adjacent lifecycle behavior remains outside this change:

- Internal cancellation propagation
- Return and refund propagation
- Inventory synchronization back to the store
- Partial fulfillment support

The current job types contain only validation, webhook, catalog, and inbound
event jobs in
[`integrationJob.schema.ts`](../src/features/admin/integrations/schema/integrationJob.schema.ts).

Shopify scopes also lack fulfillment permissions in
[`config.ts`](../src/integrations/shopify/config.ts). Shopify order-management
apps generally require fulfillment-order write scopes to manage merchant
fulfillments. See the
[Shopify fulfillment documentation](https://shopify.dev/docs/api/admin-rest/unstable/resources/fulfillmentorder).

#### Confirmed internal fulfillment triggers

An externally sourced order must be fulfilled on its source store when either
of these internal events occurs:

1. **Steadfast delivery webhook:** an authenticated `delivery_status` payload
   changes the parcel to `delivered`. The current handler normally converts an
   `in_courier` order to `completed` and sets both `delivered_at` and
   `completed_at` in
   [`webhook/steadfast/route.ts`](../src/app/api/webhook/steadfast/route.ts).
2. **Manual status update:** an authorized administrator changes the internal
   status to one whose registry `acts_as` value is `delivered` or `completed`
   through
   [`update-order-status/route.ts`](../src/app/api/admin/order-management/update-order-status/route.ts).

These are two producers of the same business milestone. They must not contain
separate Shopify or WooCommerce API implementations. Both should atomically
emit one canonical event after a successful internal status transition:

```text
order.fulfillment_requested
```

The event applies only when all of the following are true:

- `source_channel` is `shopify` or `woocommerce`.
- `connected_store_id` and `external_order_id` are present.
- Every fulfillable order item has a resolved external line and quantity.
- The order has entered a delivered/completed-equivalent state for the first
  time.
- The source-store fulfillment has not already succeeded.

Manual `delivered` followed by manual `completed`, or Steadfast `delivered`
followed by an administrator update, must still produce only one remote
fulfillment.

#### Required transaction boundary

The status mutation and creation of the integration outbox job must commit in
the same MongoDB transaction:

```text
Steadfast webhook OR manual status request
  -> validate and lock/compare the current order state
  -> update the internal order milestone
  -> insert an idempotent outbound fulfillment job
  -> commit
  -> worker sends the fulfillment to the source platform
```

The API request or webhook should not call Shopify or WooCommerce directly.
Remote APIs can be slow or unavailable, and their failure must not roll back a
legitimate internal delivery result. The worker should retry independently and
surface a visible outbound synchronization error.

A stable idempotency key should be used, for example:

```text
fulfillment:<connected_store_id>:<external_order_id>:delivered-v1
```

The job must be safe when a worker crashes after the remote platform accepts
the fulfillment but before the local job is marked successful. Before retrying,
the processor must query or reconcile the remote fulfillment state and treat an
already-fulfilled order as success.

#### Shopify fulfillment behavior

For a Shopify order, the worker should:

1. Retrieve the order's fulfillment orders through the GraphQL Admin API.
2. Match internal fulfilled quantities to Shopify fulfillment-order line items.
3. Create fulfillment only for remaining fulfillable quantities.
4. Attach the Steadfast tracking number and tracking URL when available.
5. Record Shopify fulfillment and fulfillment-order IDs locally.
6. Treat an already fulfilled, cancelled, closed, or non-fulfillable remote
   state as a reconciliation result rather than blindly creating another
   fulfillment.

The app needs the appropriate merchant-managed and, where applicable,
third-party fulfillment-order read/write scopes. `write_products` should not be
used as a substitute for fulfillment permissions.

#### WooCommerce fulfillment behavior

WooCommerce has no Shopify-equivalent fulfillment-order object in core. For a
WooCommerce order, the worker should:

1. Fetch the current remote order before mutation.
2. Move it to the configured fulfilled state, normally `completed`.
3. Add tracking information through the store's supported shipment-tracking
   extension/API when one is configured.
4. If no compatible tracking extension exists, store tracking information in
   agreed order metadata and clearly report that customer-facing tracking is
   unavailable.
5. Record the remote status, modification timestamp, and outbound result.

WooCommerce custom statuses and tracking plugins vary by store. The connection
model therefore needs a per-store fulfillment status and tracking-adapter
configuration rather than assuming every store supports the same plugin.

#### Required outbound data model

At minimum, persist these fields either on the order or in a dedicated channel
fulfillment record:

- Internal order ID and source store ID
- External order ID
- Platform
- Fulfillment idempotency key
- Requested and fulfilled quantities per external line item
- Remote fulfillment ID or WooCommerce operation identifier
- Tracking company, tracking number, and tracking URL
- Trigger source: `steadfast_webhook` or `manual_status_update`
- Requested, attempted, succeeded, reconciled, and failed timestamps
- Attempt count and last sanitized error
- Remote state observed before and after the mutation
- `pending`, `processing`, `succeeded`, `needs_review`, and `dead_letter` status

#### Steadfast security and idempotency prerequisite

The current Steadfast route accepts requests without authenticating an
`Authorization: Bearer ...` token. It also creates tracking history and changes
orders without a unique delivery-event key. A forged or repeated request could
therefore complete an order, clear its due amount, increment customer totals,
and later trigger a remote Shopify/WooCommerce fulfillment.

Before connecting this route to outbound fulfillment, it must:

- Validate a dedicated Steadfast webhook bearer token using constant-time
  comparison.
- Reject missing or invalid credentials before parsing or storing business
  data.
- Validate the payload with a strict schema.
- Require the consignment ID **and** invoice to identify the same order; the
  current `$or` lookup is unsafe for inconsistent payloads.
- Deduplicate on a stable key containing the consignment, notification type,
  status, and provider update timestamp or delivery ID.
- Ignore stale status events using the provider's `updated_at` value.
- Atomically update the order, tracking history, customer counters, and outbound
  outbox record.
- Return success for an exact duplicate only after verifying that the original
  event was durably recorded.

Only a final Steadfast `delivered` state should request remote fulfillment.
`partial_delivered` requires a separate quantity/reconciliation workflow and
must not be treated as full fulfillment.

### 2. Order-status processing is non-transactional and not idempotent

In
[`update-order-status/route.ts`](../src/app/api/admin/order-management/update-order-status/route.ts),
the following operations occur before the final order save:

- Stock reduction or restoration
- Customer completed-order counter mutation
- SMS transmission
- Follow-up creation
- Activity logging
- Payment mutation

If the request fails afterward, side effects remain even though the order status
did not change. Two concurrent requests can also read the same old status and
both reduce stock, increment customer counters, send SMS, or create follow-ups.
This can directly corrupt inventory and customer statistics.

### 3. Orders can be permanently missed

Initial synchronization imports products only. There is no order backfill or
order reconciliation job.

There is a vulnerable interval between assigning `connected_at`, registering
webhooks, and activating the store. An order created during that interval may
never enter the internal system.

Shopify explicitly recommends reconciliation because webhook delivery is not
guaranteed. See
[Shopify webhook guidance](https://shopify.dev/docs/apps/build/webhooks).

### 4. Out-of-order webhook delivery can lose orders

Both platforms import an update only if the internal order already exists:

- [`Shopify jobProcessor.ts`](../src/integrations/shopify/jobProcessor.ts)
- [`WooCommerce jobProcessor.ts`](../src/integrations/woocommerce/jobProcessor.ts)

If an update arrives before the create webhook, or the create webhook is lost,
the update is marked successful without creating the order. No later
reconciliation repairs the missing order.

## High-severity findings

### 5. Unmapped order items are incompatible with internal fulfillment

Imported items may contain:

```ts
product_variant_id: null
mapping_status: "unmapped"
```

The internal status API still permits operational progression. Stock processing
skips missing variants and continues, allowing an order to become courier or
delivered without inventory being reduced.

The error branch also calls `item.product_variant_id.toString()`. This can throw
again when the value is `null`.

Orders with `sync_status: "needs_review"` or any non-mapped item should be
blocked from confirmation and fulfillment.

### 6. Credentials are stored as plaintext

WooCommerce consumer secrets and Shopify access and refresh tokens are plain
MongoDB strings in
[`storeCredential.schema.ts`](../src/features/admin/integrations/schema/storeCredential.schema.ts).

`select: false` only prevents normal query projection. It does not provide
encryption at rest.

Required production controls include:

- Envelope encryption using KMS or another managed key service
- Key-version metadata
- Rotation support
- Decryption only within the integration worker
- Secret exclusion from backups and log exports where possible

### 7. Shopify privacy-compliance webhooks are absent

The registered topics in
[`webhookRegistration.ts`](../src/integrations/shopify/webhookRegistration.ts)
do not handle:

- `customers/data_request`
- `customers/redact`
- `shop/redact`

The system retains customer snapshots, raw order payloads, external identities,
addresses, email addresses, and phone numbers. Shopify requires apps accessing
customer or order information to process these requests. See
[Shopify privacy compliance](https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance).

### 8. Shopify permissions do not match actual responsibilities

Current scopes are:

```text
read_orders
read_customers
write_products
```

Problems:

- `write_products` is excessive if products are only mirrored.
- Fulfillment scopes are missing.
- Tracking and fulfillment operations cannot be implemented with this scope set.
- Scope changes and reauthorization requirements are not monitored.
- There is no `app/scopes_update` handling.

### 9. WooCommerce cancelled and refunded orders can enter as pending

Shopify calculates an invalid fulfillment condition for cancelled or refunded
orders. WooCommerce does not have equivalent protection in
[`orderSync.ts`](../src/integrations/woocommerce/orderSync.ts).

A newly received WooCommerce order already marked `cancelled`, `failed`,
`trash`, or `refunded` can still be inserted with internal
`order_status: "pending"` and appear fulfillable.

### 10. Inactive or unavailable products cause silent order loss

The processors intentionally mark orders containing inactive or missing
products as successfully ignored:

- [`Shopify jobProcessor.ts`](../src/integrations/shopify/jobProcessor.ts)
- [`WooCommerce jobProcessor.ts`](../src/integrations/woocommerce/jobProcessor.ts)

Because the event becomes `succeeded`, activating or mapping the product later
does not replay the order. A safer design imports the order as `needs_review`,
retains immutable line snapshots, and blocks fulfillment until resolution.

### 11. Internal authorization is too broad

Connected-store administrative APIs generally reject only customers. Almost
any authenticated employee role may therefore be able to connect a store,
disable order processing, trigger synchronization, modify mirrored products, or
delete a store and its integration history.

Recommended explicit permissions:

- `commerce.store.connect`
- `commerce.store.configure`
- `commerce.store.delete`
- `commerce.product.manage`
- `commerce.sync.trigger`

## Medium-severity findings

### 12. Store deletion destroys operational audit evidence

Deleting a connected store removes credentials, webhooks, events, jobs,
mappings, and catalog records. This eliminates incident and delivery evidence.

Production behavior should normally soft-delete the connection, revoke
credentials, disable webhooks, retain sanitized event and job history according
to policy, and preserve order source attribution.

### 13. No outbound conflict model exists

The order schema has `last_change_origin` and `sync_status`, but lacks:

- External version at mutation time
- Expected external state
- Outbound operation ID
- Remote fulfillment or refund ID
- Last successful outbound synchronization timestamp
- Reconciliation state
- Conflict-resolution decision

Future outbound synchronization could therefore overwrite merchant changes or
create duplicate fulfillments.

### 14. Product mapping is SKU/barcode-only and global

Automatic mapping queries internal variants globally by SKU or barcode. It
correctly marks multiple candidates as conflicts, but there is no per-store
mapping policy, formal SKU normalization policy, bundle/component mapping,
unit-of-measure compatibility, mapping history, approval workflow, or protection
against later SKU reuse.

### 15. Money precision uses JavaScript numbers

Orders, taxes, shipping, discounts, refunds, and product prices use
floating-point numbers. Financial calculations should use integer minor units
or MongoDB Decimal128.

Rounding disagreements can occur between Shopify, WooCommerce, internal invoice
totals, courier COD amounts, and refund calculations.

### 16. Inventory has no reservation or transaction ledger

Inventory is changed directly during status transitions. There is no inventory
transaction or reservation record tied to the order, order item, transition,
idempotency key, reversal, or external inventory movement. Negative inventory
is explicitly permitted.

### 17. WooCommerce SSRF protection has a DNS-rebinding gap

The URL validator rejects resolved private addresses, which is a useful control.
However, validation and the actual fetch perform separate DNS resolutions in
[`client.ts`](../src/integrations/woocommerce/client.ts). An attacker controlling
DNS could return a public address during validation and a private address during
connection.

A hardened implementation should pin the verified IP or use a controlled
outbound proxy.

### 18. Invalid webhook requests are persisted

Invalid webhook bodies are stored as rejected integration events. If a webhook
URL leaks, an attacker cannot forge valid signatures but may create database
pressure using unique payloads.

Recommended controls:

- Rate limiting by store key and source
- Rejected-event sampling or caps
- Metrics and alert thresholds
- Shorter retention for invalid payloads

### 19. No practical dead-letter recovery interface

Failed jobs become `dead_letter`, but administrators cannot inspect failures,
retry safely, replay an event, skip it with a recorded reason, or reconcile the
affected resource through the UI.

### 20. No integration-specific automated tests found

No dedicated Shopify or WooCommerce test suite was found for:

- OAuth and callback attacks
- Webhook signature verification
- Duplicate or out-of-order delivery
- Worker crashes and transaction retries
- Product mapping conflicts
- Concurrent status changes
- Partial refunds and fulfillments
- Store uninstall and customer redaction
- Catalog pagination and reconciliation

## Positive implementation findings

The current implementation has several strong foundations:

- OAuth state is hashed, expiring, and single-use.
- Shopify callback HMAC uses constant-time comparison.
- Webhooks validate the raw request body.
- Store and callback-domain identity are checked.
- Payload sizes and outbound HTTP timeouts are bounded.
- Webhook receipt is separated from asynchronous processing.
- MongoDB unique indexes protect external order and event identities.
- Catalog sync supports product and variant pagination.
- Catalog deletion uses archive semantics.
- Manual mappings are protected from automatic replacement.
- Worker jobs use retry, backoff, and dead-letter states.
- Store activation waits for product synchronization and webhook registration.

## Release decision

**No-go for production fulfillment.**

## Recommended remediation order

1. Make internal status transitions atomic and idempotent.
2. Block fulfillment of unresolved external line items.
3. Add initial order catch-up and scheduled reconciliation.
4. Import update webhooks when the create webhook is missing.
5. Add outbound fulfillment, tracking, cancellation, and refund jobs.
6. Encrypt credentials at rest.
7. Add Shopify compliance webhooks and correct Shopify scopes.
8. Add inventory and financial ledgers.
9. Add granular commerce permissions.
10. Build an integration test matrix and dead-letter recovery console.

## Required production test matrix

At minimum, release qualification should cover:

| Area | Required scenarios |
| --- | --- |
| OAuth | Success, denial, expired state, replay, bad HMAC, wrong domain, invalid callback URL |
| Catalog | Empty catalog, pagination, more than 100 variants, create/update/delete, reused SKU, duplicate barcode |
| Webhooks | Valid/invalid signature, duplicate delivery, update before create, delayed delivery, worker downtime |
| Orders | Guest and registered customer, unmapped item, deleted product, cancelled/refunded order, invalid address |
| Money | Discounts, shipping tax, partial payment, partial refund, full refund, rounding boundaries |
| Inventory | Concurrent transition, retry after failure, cancellation, return, bundle, negative-stock protection |
| Fulfillment | Partial/full fulfillment, tracking update, courier failure, cancellation after fulfillment |
| Reliability | Redis outage, MongoDB failover, worker crash, dead-letter replay, reconciliation recovery |
| Security | RBAC, SSRF, secret exposure, webhook abuse, OAuth replay, audit retention |
| Privacy | Customer data request, customer redaction, shop redaction, uninstall retention |
