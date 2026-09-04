# Multi-Channel Commerce Integration Plan

## Holy Gift E-Commerce

**Status:** WooCommerce and Shopify connector implementation  
**Immediate scope:** Multiple WooCommerce and Shopify stores; custom stores remain the next adapter target  
**Primary requirement:** A user can connect multiple stores and manage all orders from one central system.

---

## 1. Executive summary

The system should become a multi-channel commerce management platform. Users should be able to connect multiple WooCommerce stores, Shopify stores, and custom websites. All orders should be imported into the existing central order system and displayed in one order table.

**WooCommerce decision:** Enhance the existing `Order`/`OrderItem` models rather than creating a second operational order table. Persist Woo catalog copies in explicit `WooCommerceProduct`/`WooCommerceVariation` models, keep raw credentials in a separately access-restricted secret document, and process webhooks through a durable worker. See [section 22](#22-woocommerce-first-technical-design).

**Shopify decision:** Reuse the same canonical order/event/job/store abstractions with explicit `ShopifyProduct`, `ShopifyVariant`, and `ShopifyProductMapping` collections. Use GraphQL Admin API `2026-07`, expiring offline OAuth tokens, shop-specific webhook subscriptions, product-only initial synchronization, and webhook-only order ingestion. Setup details are in [`SHOPIFY_INTEGRATION_SETUP.md`](./SHOPIFY_INTEGRATION_SETUP.md). Deferred cross-channel courier hardening is recorded in [`DEFERRED_FULFILLMENT_HARDENING.md`](./DEFERRED_FULFILLMENT_HARDENING.md).

Every order must retain:

- the internal order number;
- the originating connected store;
- the external platform order ID and number;
- the external order URL when available;
- synchronization status;
- internal payment, fulfillment, cancellation, and return status.

Target architecture:

```
Connected stores
    ↓
Platform-specific adapters
    ↓
Canonical order and product format
    ↓
Central Order and OrderItem models
    ↓
Central inventory, payment, courier, and reporting workflows
```

The system should not create separate order tables for WooCommerce, Shopify, and custom websites. It should keep one canonical order system with store/channel ownership and external identity.

---

## 2. Current architecture and implications

The current system already has a central Order and separate OrderItem model. That is a good foundation for multi-channel order management.

Before relying on external channels, these issues should be addressed:

1. Storefront prices and discounts are client-authoritative.
2. There is no stock reservation model.
3. There is no immutable stock-movement ledger.
4. Order creation is not fully transactional or idempotent.
5. Order status side effects are spread across multiple endpoints.
6. Order items do not preserve complete historical product snapshots.
7. There is no external product/variant mapping model.
8. There is no external order identity model.
9. Payment attempts and refunds are not represented as a coherent ledger.
10. Product and variant deletion can damage historical references.

These issues do not require separate order systems. They require strengthening the current canonical order system before external synchronization is enabled.

---

## 3. Goals and initial non-goals

### Goals

- Connect multiple WooCommerce stores per user or organization.
- Connect multiple Shopify stores per user or organization.
- Support custom websites through a documented integration API.
- Import all external orders into one central order table.
- Prevent duplicate order imports.
- Preserve external order and product identifiers.
- Map external products and variants to internal products and variants.
- Manage payment, fulfillment, cancellation, return, and courier workflows centrally.
- Synchronize inventory across connected channels.
- Push shipment and tracking updates back to the originating stores.
- Provide synchronization status, errors, retries, and reconciliation.
- Keep raw external payloads for diagnostics and reprocessing.
- Support additional platforms without redesigning the order domain.

### Initial non-goals

- Full multi-currency accounting.
- Complex marketplace settlement and commission accounting.
- Automatic customer merging based only on name or phone number.
- Two-way synchronization of every platform setting.
- Replacing each platform's product-management interface.

The first version should focus on orders, product mapping, inventory, fulfillment, and reliable synchronization.

---

## 4. Core architectural decisions

### 4.1 One order table

All channels use the same internal Order and OrderItem models.

Do not create separate models such as:

```
WooCommerceOrder
ShopifyOrder
CustomWebsiteOrder
```

Each order references a connected store and stores the external identity.

### 4.2 Connected store as a first-class entity

The system must distinguish between a platform and a specific store. Two WordPress websites are two connected stores, even though both use WooCommerce.

Example labels:

```
WordPress Website 1
WordPress Website 2
Shopify Store 1
Custom Website 1
```

Do not rely only on a general source field. The existing source concept may be used for order-source or agent classification; store identity needs its own reference.

### 4.3 Internal system as operational authority

Recommended ownership:

```
Central system: inventory, internal order status, courier, reporting
External store: storefront presentation and external order identity
```

External payment and fulfillment statuses should be retained, but should not blindly overwrite internal operational status.

### 4.4 Platform adapters

WooCommerce and Shopify logic should be isolated behind adapters:

```
CommercePlatformAdapter
├── WooCommerceAdapter
├── ShopifyAdapter
└── CustomStoreAdapter
```

The central order workflow should consume a canonical format rather than platform-specific payloads.

### 4.5 Webhooks plus catalog reconciliation

WooCommerce order ingestion is deliberately webhook-only. Do not call the Woo order list or order detail endpoints for initial import, manual sync, scheduled reconciliation, or webhook enrichment. Product/catalog reconciliation remains available because products are mirrored locally. Order webhook delivery health, durable raw-event storage, retries, alerts, and idempotency provide the recovery controls for orders.

### 4.6 Idempotency everywhere

Repeated events and retried jobs must not create duplicate orders, payments, stock movements, shipments, or inventory updates.

---

## 5. Proposed domain model

### 5.1 ConnectedStore

Suggested fields:

| Field                       | Purpose                                     |
| --------------------------- | ------------------------------------------- |
| id                          | Internal store ID                           |
| owner_id or organization_id | Store owner/tenant                          |
| name                        | User-facing label, e.g. WordPress Website 1 |
| platform                    | woocommerce, shopify, custom, internal, pos |
| store_url                   | Store URL                                   |
| status                      | active, paused, disconnected, error         |
| currency                    | Store currency                              |
| timezone                    | Store timezone                              |
| connection_type             | OAuth, API key, private app, or custom API  |
| credential_reference        | Reference to access-restricted raw secrets  |
| last_sync_at                | Last successful synchronization             |
| last_error_at               | Last synchronization failure                |
| last_error_message          | Safe diagnostic summary                     |
| created_at                  | Creation time                               |
| updated_at                  | Update time                                 |

Credentials must not be stored as plain text in ordinary application documents or returned to the browser.

### 5.2 Store credentials

Keep credentials separate from display-oriented store data where practical.

Suggested concepts:

```
connected_store_id
credential_type
access_token
consumer_key
consumer_secret
webhook_secret
scopes
expires_at
rotated_at
```

Only server-side integration code should select and use credentials.

### 5.3 Order fields for multi-channel support

The existing Order should gain concepts equivalent to:

```
connected_store_id
platform
external_order_id
external_order_number
external_order_url
external_created_at
external_updated_at
woo_status                  // WooCommerce-only status mirror for Woo orders
external_payment_status
external_fulfillment_status
source_store_name_snapshot
imported_at
last_synced_at
sync_status
```

Primary duplicate-prevention constraint:

```
unique(connected_store_id, external_order_id)
```

Internal storefront and POS orders can have no external order ID but should reference internal channels such as internal or pos.

### 5.4 Order identity

Keep separate identifiers:

```
internal_order_number = HG-000005
external_order_number = #10482
external_order_id = platform-specific permanent ID
```

The internal number is used for central operations. The external number is used when communicating with the source platform or its customer.

### 5.5 OrderItem snapshots

Each order item should preserve historical values:

```
product_id
product_variant_id
external_product_id
external_variant_id
mapping_status
product_title_snapshot
variant_title_snapshot
sku_snapshot
barcode_snapshot
selected_attributes_snapshot
image_snapshot
unit_price_snapshot
discount_snapshot
tax_snapshot
cost_snapshot
currency
```

These snapshots prevent historical orders from changing when catalog data changes or products are archived.

### 5.6 WooCommerceProductMapping

This maps external products or variants to internal catalog records.

| Field                    | Purpose                                       |
| ------------------------ | --------------------------------------------- |
| connected_store_id       | Store where the item exists                   |
| external_product_id      | External product ID                           |
| external_variant_id      | External variant ID                           |
| product_id               | Internal product                              |
| product_variant_id       | Internal variant                              |
| mapping_status           | mapped, unmapped, conflict, ignored, archived |
| external_sku             | External SKU                                  |
| last_external_updated_at | External catalog update time                  |
| last_synced_at           | Last successful sync                          |
| mapping_source           | Manual, SKU, barcode, or automatic rule       |
| mapping_confidence       | Optional confidence indicator                 |

Recommended uniqueness:

```
unique(connected_store_id, external_variant_id)
```

Whether an internal variant may map to multiple external listings on one store must be decided explicitly.

### 5.7 ExternalCustomerIdentity

Suggested fields:

```
connected_store_id
external_customer_id
customer_id
external_email
external_phone
last_seen_at
```

Phone or email may assist matching, but automatic merging needs a documented policy.

### 5.8 IntegrationEvent

This stores inbound and outbound events.

```
connected_store_id
direction                  // inbound or outbound
event_id
event_type
external_resource_id
payload_reference or payload
status                     // received, processing, succeeded, failed, dead_letter
attempt_count
available_at
processed_at
error_code
error_message
created_at
```

Inbound event IDs should be unique per connected store.

### 5.9 SyncJob and SyncCheckpoint

These support polling and reconciliation:

```
connected_store_id
resource_type              // orders, products, inventory, fulfillment
cursor or updated_since
started_at
completed_at
status
records_read
records_created
records_updated
records_failed
```

### 5.10 InventoryReservation and StockMovement

Multi-channel selling requires an inventory ledger.

InventoryReservation should identify:

```
product_variant_id
order_id
quantity
status                     // active, released, converted, cancelled
expires_at
```

StockMovement should identify:

```
product_variant_id
quantity_delta
movement_type              // purchase, sale, reservation, release, return, adjustment
source_type                // order, external_order, purchase, return, admin
source_id
connected_store_id
idempotency_key
created_by
created_at
```

### 5.11 Payment and refund records

External channels may report paid, pending, failed, partially refunded, or refunded. A single order-level field is not sufficient.

Use separate records equivalent to:

```
PaymentAttempt
PaymentEvent
Refund
```

These should retain external transaction IDs, amounts, currency, gateway, event IDs, and verification state.

---

## 6. Canonical order lifecycle

### 6.1 Import flow

```
External store creates or updates order
        ↓
Webhook or reconciliation discovers change
        ↓
Verify signature and connected store
        ↓
Persist inbound event idempotently
        ↓
Fetch complete external order
        ↓
Normalize through platform adapter
        ↓
Resolve customer identity
        ↓
Resolve product and variant mappings
        ↓
Create or update canonical order
        ↓
Reserve or allocate inventory
        ↓
Create payment and fulfillment records
        ↓
Run internal order workflow
```

### 6.2 New order import

1. Validate that the connected store is active.
2. Verify webhook or job authorization.
3. Check the external event ID for duplicate processing.
4. Check connected_store_id plus external_order_id for an existing order.
5. Fetch the complete order if the event payload is incomplete.
6. Normalize customer, address, items, prices, payment, and fulfillment.
7. Resolve product and variant mappings.
8. Calculate or verify totals according to channel policy.
9. Create the internal order and items in a transaction.
10. Create the appropriate reservation or stock movement.
11. Record synchronization success.
12. Schedule outbound actions if needed.

### 6.3 Existing order update

1. Compare the external updated timestamp or version.
2. Ignore stale events.
3. Apply only allowed changes.
4. Reconcile item, payment, fulfillment, cancellation, and refund changes.
5. Record the change and its source.

### 6.4 Idempotent operations

The following must be safe to retry:

- order import and update;
- payment event processing;
- refund processing;
- stock deduction and release;
- shipment creation;
- tracking update;
- inventory push;
- webhook registration.

---

## 7. Platform adapter responsibilities

Each adapter should expose the same conceptual capabilities.

### 7.1 Connection operations

```
connect
testConnection
refreshCredentials
disconnect
registerWebhooks
removeWebhooks
```

### 7.2 Read operations

```
fetchOrder
listOrdersUpdatedSince
fetchProduct
listProductsUpdatedSince
fetchInventory
fetchCustomer
```

### 7.3 Write operations

```
updateInventory
createShipment or fulfillment
updateTracking
cancelOrder, when supported
createRefund, when supported and approved
```

### 7.4 WooCommerce

The WooCommerce adapter should support:

- independent connection and credentials for each website;
- order webhooks and polling;
- product and variation discovery;
- SKU and variation mapping;
- payment and fulfillment status normalization;
- inventory update;
- shipment/tracking update according to store capability.

### 7.5 Shopify

The Shopify adapter should support:

- independent store authorization and credential lifecycle;
- order webhooks and polling;
- product and variant discovery;
- SKU and variant mapping;
- payment and fulfillment status normalization;
- inventory-level updates;
- fulfillment and tracking updates.

Shopify-specific concepts should remain inside the adapter.

### 7.6 Custom website API

Custom websites should use a documented contract instead of direct database access.

Minimum capabilities:

```
Create or update order
Send order event
Read product mapping
Read available inventory
Receive inventory update
Receive fulfillment update
```

Every request should include an external order ID, idempotency key, customer/address data, line items, amounts and currency, payment status, and fulfillment status.

---

## 8. Product and variant mapping

### 8.1 Automatic matching priority

Recommended order:

1. Existing external variant mapping.
2. Exact external SKU match.
3. Exact barcode match.
4. Explicit platform metadata mapping.
5. Manual mapping.

Title-based matching should only produce a suggestion, never an automatic final mapping.

### 8.2 Unmapped items

An order with an unmapped item should still be imported, but should be marked:

```
order_sync_status = needs_review
item_mapping_status = unmapped
inventory_effect = blocked
```

After an operator maps the item, the order can be safely reprocessed.

### 8.3 Mapping conflicts

Conflicts include:

- one external variant matching multiple internal variants;
- an external SKU changing;
- a mapped internal variant being archived;
- an external item having no SKU or barcode;
- multiple external listings representing one internal variant.

Conflicts must be visible and must not silently select a product.

### 8.4 Catalog ownership

Recommended initial policy:

```
Internal system: SKU, stock, cost, and operational status
External store: listing presentation and external IDs
```

Full two-way catalog-content synchronization should be a later phase.

---

## 9. Inventory synchronization

### 9.1 Inventory source of truth

The central system should be the inventory source of truth. External channels should receive available quantities for mapped variants.

### 9.2 Available quantity

Do not publish raw ProductVariant.stock directly. Define:

```
available stock
= on-hand stock
- active reservations
- safety buffer
```

### 9.3 External order flow

```
External order imported
        ↓
Product mappings verified
        ↓
Availability checked
        ↓
Reservation created
        ↓
Order confirmed or payment rule satisfied
        ↓
Reservation converted to stock movement
        ↓
Updated quantity pushed to all mapped channels
```

### 9.4 Cancellation and return

Cancellation or return should release or restore stock only when an earlier reservation or stock movement exists. Every release or restoration needs an idempotency key.

### 9.5 Push failures

If central inventory changes but an external update fails:

1. Keep the valid internal inventory change.
2. Mark the channel update as failed.
3. Retry with backoff.
4. Alert after the retry limit.
5. Show the store in an inventory exception report.

---

## 10. Payment and fulfillment design

### 10.1 Payment

External payment information should be treated as an external assertion until verified according to the integration policy.

Record:

```
connected_store_id
order_id
external_payment_id
payment_method
amount
currency
status
event_id
received_at
verified_at
```

Do not overwrite payment history. Append payment events and recalculate the order summary.

The first multi-channel release should explicitly support BDT only or define currency conversion and reconciliation rules.

### 10.2 Separate status dimensions

Use separate fields for:

```
internal_order_status
payment_status
fulfillment_status
external_order_status
external_payment_status
external_fulfillment_status
sync_status
```

One status field cannot safely represent all these dimensions.

### 10.3 Internal fulfillment lifecycle

Align exact names with existing business terminology, but define one central state machine, for example:

```
pending
confirmed
processing
ready_to_ship
in_courier
delivered
completed
cancelled
returned
partially_returned
on_hold
needs_review
```

### 10.4 Fulfillment updates

When the central system ships an order:

1. Store courier and tracking data internally.
2. Create an outbound integration event.
3. Send fulfillment/tracking information to the originating store.
4. Record the external response.
5. Retry failures without creating duplicate fulfillments.

Record the origin of every status change to prevent synchronization loops:

```
change_origin = external_webhook
change_origin = internal_admin
change_origin = courier_callback
```

---

## 11. Synchronization architecture

### 11.1 Webhook processing

Webhook endpoints should:

1. Identify the connected store.
2. Verify the platform signature or shared secret.
3. Validate the event envelope.
4. Store the event idempotently.
5. Return success quickly.
6. Process the event asynchronously.

Long-running order, inventory, courier, payment, or notification work should not run inside the webhook request.

### 11.2 Worker responsibilities

Workers should process:

- order imports and updates;
- product synchronization;
- inventory pushes;
- fulfillment pushes;
- payment events;
- reconciliation jobs;
- retries and dead-letter events.

Job state must be durable and safe for multiple application instances.

### 11.3 Retry policy

```
Temporary network/API error → retry
Rate limit → retry after platform delay
Authentication failure → pause store and alert
Validation error → needs review
Mapping conflict → needs review
Duplicate event → acknowledge without processing
```

### 11.4 Catalog reconciliation

Recommended initial jobs:

- inventory reconciliation every 15–30 minutes;
- product mapping discovery daily or on demand;
- full product reconciliation daily or on demand.

The schedule must respect platform rate limits.

### 11.5 Stale updates

Use external updated timestamps, versions, or event sequence numbers. Older external updates must not overwrite newer canonical state.

---

## 12. Administration interface

### 12.1 Connected stores

Show:

- store name and platform;
- connection status;
- last successful sync;
- last error;
- order/product/inventory sync controls;
- reconnect and credential rotation;
- pause/disconnect action;
- webhook verification status.

### 12.2 Product mappings

Provide:

- unmapped external products and variants;
- SKU/barcode suggestions;
- manual mapping;
- conflict list;
- mapping history;
- reprocess-order action after mapping.

### 12.3 Unified order list

Recommended columns:

| Column         | Example               |
| -------------- | --------------------- |
| Internal order | HG-000005             |
| Store          | WordPress Website 1   |
| Platform       | WooCommerce           |
| External order | #10482                |
| Customer       | Customer name         |
| Total          | ৳1,250                |
| Payment        | Paid                  |
| Fulfillment    | Processing            |
| Sync           | Synced / Needs review |
| Created        | Date/time             |

Requested display:

```
Order #HG-000005 · WordPress Website 1
External order: #10482
```

### 12.4 Order details

Show:

- internal and external identifiers;
- originating store and platform;
- customer and addresses;
- item mapping status;
- payment event timeline;
- inventory reservations and stock movements;
- courier timeline;
- inbound/outbound synchronization events;
- errors and retry actions.

### 12.5 Sync exception center

Provide one place for failed imports, mapping conflicts, inventory failures, fulfillment failures, authentication errors, rate limits, and stale orders.

---

## 13. Security requirements

### Credentials

- Exclude raw store credentials from normal queries, serializers, logs, and API responses.
- Never return access tokens or API secrets to the browser.
- Never place secrets or payment tokens in URLs.
- Restrict credential access to integration workers.
- Support credential rotation and revocation.
- Do not log secret values.

### Webhooks

- Verify signatures before accepting events.
- Use a per-store secret where supported.
- Reject stale or malformed requests.
- Store event IDs for replay protection.
- Rate-limit webhook endpoints.

### Authorization

Store connections, mappings, order details, synchronization actions, and credential rotation must be scoped to the owning user or organization.

### Audit logs

Record who connected a store, changed a mapping, replayed an event, changed an order status, and caused each inventory movement.

---

## 14. Data consistency rules

1. One external order ID can exist only once per connected store.
2. One inbound event ID can be processed only once per connected store.
3. One external variant cannot map to two internal variants simultaneously.
4. One stock-movement idempotency key can be applied only once.
5. One external payment transaction ID cannot belong to multiple orders.
6. One external fulfillment ID cannot create multiple internal shipments.
7. Stale external updates cannot overwrite newer state.
8. An unmapped item cannot automatically deduct inventory.
9. A cancellation cannot restore stock without an earlier reservation or deduction.
10. A refund cannot exceed the captured or refundable amount.

---

## 15. Reporting

Reports should group by connected store, platform, product, variant, payment method, fulfillment status, order source, and date range.

Important metrics:

- orders and revenue by store;
- cancelled orders by store;
- unmapped order items;
- synchronization failures;
- inventory conflicts;
- external orders not imported;
- internal orders not reflected externally;
- oversell incidents;
- average synchronization delay.

Retain external totals for reconciliation while using canonical internal totals for operational reporting.

---

## 16. API boundaries

Exact route names can be decided later, but responsibilities should be separated.

### Connected stores

```
GET    /api/connected-stores
POST   /api/connected-stores
GET    /api/connected-stores/:id
PATCH  /api/connected-stores/:id
DELETE /api/connected-stores/:id
POST   /api/connected-stores/:id/test
POST   /api/connected-stores/:id/sync
```

### Webhooks

```
POST /api/integrations/:platform/:storeKey/webhook
```

### Product mappings

```
GET   /api/connected-stores/:id/product-mappings
POST  /api/connected-stores/:id/product-mappings
PATCH /api/product-mappings/:id
POST  /api/product-mappings/:id/reprocess
```

### Synchronization

```
GET  /api/sync-events
POST /api/sync-events/:id/retry
POST /api/connected-stores/:id/reconcile
```

### Custom website API

The custom API should be versioned and authenticated separately from internal admin APIs:

```
POST /api/integration/v1/orders
POST /api/integration/v1/order-events
GET  /api/integration/v1/inventory
POST /api/integration/v1/fulfillment-events
```

---

## 17. Rollout plan

### Phase 0: Decisions and safety foundation

Before connecting external stores:

- decide user/organization ownership;
- decide inventory source of truth;
- define currency scope;
- define status mappings;
- define customer matching rules;
- define product mapping rules;
- make pricing and discounts server-authoritative;
- introduce idempotency;
- close current authorization and order IDOR risks;
- define payment and refund records.

### Phase 1: Multi-channel data foundation

- introduce ConnectedStore;
- add external order identity;
- add channel product mapping;
- add external customer identity;
- add integration events and sync jobs;
- add order-item snapshots;
- define the canonical order contract.

### Phase 2: WooCommerce read-only import

- connect multiple WooCommerce stores;
- validate credentials;
- register and verify webhooks;
- create new orders only from verified `order.created` webhook payloads;
- update only already-known orders from verified `order.updated` webhook payloads;
- show all orders in the unified table;
- expose unmapped products for review;
- do not push inventory or fulfillment yet.

### Phase 3: WooCommerce central order operations

- make imported and internal orders use the same command/state service;
- support Woo orders in the current assignment, courier, note, payment, and order-detail UI;
- freeze operational data after the documented boundary;
- block unsafe actions for unmapped items or missing courier contact data;
- ensure webhook imports never run storefront order side effects.

### Phase 4: WooCommerce outbound status

- use an outbox for outbound changes;
- push only approved cancellation/completion mappings initially;
- handle echo webhooks without loops;
- add retry, dead-letter, and conflict visibility;
- keep tracking internal unless a named Woo tracking plugin adapter is configured.

### Phase 5: Inventory synchronization

- implement reservations;
- implement stock movements;
- make stock changes idempotent;
- make internal inventory authoritative;
- push available stock to mapped external variants;
- add retry and reconciliation screens;
- block stock movement for unmapped items.

### Phase 6: Shopify read-only import

- implement the Shopify adapter only after the Woo lifecycle is stable;
- connect multiple Shopify stores;
- import and reconcile orders;
- reuse the same order, mapping, event, and job infrastructure;
- verify Shopify-specific status and payment mappings.

### Phase 7: Fulfillment synchronization

- centralize courier submission;
- record shipment and tracking entities;
- push tracking to the originating platform;
- synchronize cancellation and fulfillment status;
- add loop prevention and outbound event logs.

### Phase 8: Custom website API

- publish the versioned custom-store API;
- issue per-store credentials;
- support signed order events;
- provide inventory and fulfillment callbacks;
- publish integration documentation.

### Phase 9: Operational maturity

- automated daily reconciliation;
- sync exception dashboard;
- dead-letter processing;
- monitoring and alerting;
- rate-limit management;
- audit reports;
- data repair tools.

---

## 18. MVP definition

The first usable release should include:

- multiple connected stores;
- WooCommerce support first;
- one unified order table;
- store label on every external order;
- external order number and link;
- external order deduplication;
- product and variant mapping;
- webhook and polling import;
- sync status and retry;
- raw event history;
- unmapped-item review;
- internal order processing without external inventory push.

Reliable order import and visibility should be proven before enabling two-way stock and fulfillment updates.

---

## 19. Acceptance criteria

### Store management

- A user can connect Store A and Store B even when both use WooCommerce.
- Each store has independent credentials, status, webhook configuration, and sync history.
- Disconnecting one store does not affect another store.

### Order import

- A new external order appears in the central order table.
- The row shows the correct store label, platform, external order number, and internal order number.
- Repeated webhooks do not create duplicate orders.
- Reconciliation repairs a missed webhook.
- Older external updates cannot overwrite newer changes.

### Product mapping

- An external variant can be mapped to an internal variant.
- An unmapped item is visible as needs_review.
- An unmapped item does not deduct inventory automatically.
- Mapping an item allows safe order reprocessing.

### Inventory and fulfillment

- Every stock movement is traceable to an order or adjustment.
- Repeated cancellation and return events do not restore stock twice.
- Inventory push failures are retried and visible.
- A central shipment can be associated with the correct external order.
- A repeated fulfillment request does not create duplicate shipments.

### Security

- Store credentials are not exposed in API responses or browser storage.
- Webhook signatures are verified.
- Users cannot view or modify stores and orders outside their organization.
- Integration activity is auditable.

---

## 20. Decisions for the WooCommerce release

The WooCommerce-first analysis resolves the earlier open questions as follows:

1. The current application is single-tenant. Connected stores are protected by existing admin permissions; an `organization_id` should not be added until a real organization boundary exists.
2. One internal variant may map to listings in multiple stores, but only one sellable external item in a given store may own a specific external-item key.
3. The central system will eventually be the inventory authority. Inventory push is disabled in the first inbound-import milestone because the current stock workflow is not idempotent.
4. The first release accepts BDT stores only. A non-BDT store can connect for catalog inspection but order import is paused as `unsupported_currency`.
5. Orders are imported in every WooCommerce payment state. Payment and fulfillment are separate dimensions; unpaid orders are not discarded.
6. WooCommerce status is always retained as `woo_status`. It initializes an internal order but does not continually overwrite an order already being operated centrally.
7. Only authorized internal admins may initiate cancellation or refund. Automatic refund creation is outside the first release.
8. External edits may update the canonical order only while it is operationally mutable. After confirmation/allocation/courier submission, conflicts are recorded for review instead of overwriting items, address, or totals.
9. A registered WooCommerce customer is linked through `ExternalCustomerIdentity`; otherwise exact normalized phone matching is used. Email/name alone never silently merges customers.
10. Unmapped items are imported with complete snapshots, a nullable internal variant reference, and `needs_review`. They do not change inventory.
11. The first outbound status policy is deliberately small: central cancellation before shipment may push `cancelled`, and central completion may push `completed`. Other status writes are added only after loop-prevention tests pass.
12. WooCommerce core has order status but no universal shipment/tracking contract. Tracking push requires a separately supported WooCommerce shipment-tracking plugin or a documented metadata contract.
13. Webhooks target near-real-time import. Reconciliation runs every five minutes with an overlap window and a daily wider audit.
14. Transient jobs retry with exponential backoff and jitter; after 8 attempts they enter `dead_letter`. Authentication, validation, and mapping errors do not retry blindly.
15. Raw webhook bodies containing customer data are retained for 30 days by default. Event metadata and payload hashes may be retained longer for audit.

Future Shopify/custom-store decisions remain adapter-specific and must not weaken these canonical boundaries.

---

## 21. Final recommendation

Build the feature around four stable boundaries:

```
ConnectedStore
WooCommerceProductMapping
CanonicalOrder
IntegrationEvent
```

Then build WooCommerce, Shopify, and custom-store adapters around those boundaries.

Desired order display:

```
Order #HG-000005 · WordPress Website 1
Platform: WooCommerce
External order: #10482
Status: Processing
Payment: Paid
Sync: Synchronized
```

Safest implementation sequence:

```
Data model and idempotency
        ↓
WooCommerce read-only import
        ↓
WooCommerce central order operations and outbound status
        ↓
Inventory synchronization
        ↓
Shopify read-only import
        ↓
Custom website API
```

This gives the system one reliable order workflow while preserving the correct store label, external identifiers, platform status, and synchronization history for every order.

---

## 22. WooCommerce-first technical design

This section is the implementation decision for the first connector. It is based on the current repository and the current WooCommerce `wc/v3` REST API.

### 22.1 Compatibility verdict

Use the existing `Order` and `OrderItem` collections as the central order table. Do not introduce `WooCommerceOrder` as a second operational order model.

The existing models fit only after these changes:

| Current constraint                         | Why it fails for WooCommerce                              | Required change                                                                                               |
| ------------------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `Order.customer` is required               | Guest/external orders may have no linkable phone/customer | Make the reference optional and add a historical `customer_snapshot` that freezes at the operational boundary |
| `OrderItem.product_variant_id` is required | A line may arrive before catalog mapping                  | Make it optional for external items; block inventory effects until mapped                                     |
| No store/external identity                 | The same Woo ID can occur in two stores                   | Add store and external fields plus a partial unique compound index                                            |
| No item identity/snapshot                  | Product changes or deletion break history                 | Add external line/product/variation IDs and title/SKU/attribute/image snapshots                               |
| BDT is implicit                            | Woo orders declare currency and tax totals                | Persist currency and Woo financial snapshots; reject non-BDT operational import in v1                         |
| One mutable status path does not exist     | Current endpoints have different stock/SMS effects        | Route integration changes through a canonical command service, never directly through existing route handlers |

`order_source` must remain the existing marketing/agent classification. It must not be overloaded with connected-store identity. A WooCommerce order remains `order_type: "online"` and gains a separate `source_channel: "woocommerce"`.

### 22.2 Connection is key authorization, not customer login

WooCommerce's application authentication endpoint is the correct Connect-button flow. Although it redirects through the store, it generates REST API consumer credentials; it is not a customer-login session and should not be described internally as a reusable OAuth access token.

Use the UI label **WooCommerce (WordPress)** rather than only **WordPress**. WordPress by itself does not guarantee that WooCommerce or the `wc/v3` API exists. Persist the platform value as `woocommerce`; keep `shopify` and `custom` as the other selector values.

Connection sequence:

```
Admin selects WooCommerce and enters https://shop.example.com
        |
Validate and normalize the URL; create one-time ConnectionAttempt
        |
Redirect to https://shop.example.com/wc-auth/v1/authorize
        |
Store administrator approves read_write access
        |                              |
Woo POSTs keys to callback_url         Browser returns to return_url
        |                              |
Store raw keys and enqueue validation <-- UI polls connection state
        |
Validate wc/v3 + system status
        |
Register webhooks first, then enqueue baseline catalog/order sync
```

Required authorization parameters:

```text
app_name=Holy Gift Commerce
scope=read_write
user_id=<256-bit one-time opaque connection token>
return_url=https://our-app.example.com/admin/integrations/woocommerce/return
callback_url=https://our-app.example.com/api/integrations/woocommerce/auth/callback
```

Important safeguards:

- Accept HTTPS store origins only in production. Normalize scheme/host/port and remove trailing slash; reject credentials, query strings, fragments, and unexpected paths.
- Protect every outbound store request against SSRF. Resolve DNS, reject loopback/private/link-local/reserved addresses, revalidate every redirect, and limit redirects and response sizes.
- Store only a hash of the one-time connection token, expire it after 10 minutes with a TTL index, and accept it once. The callback is not a logged-in browser request, so this token is the binding between the callback and the initiating admin/store URL.
- The credential POST and browser return can arrive in either order. The return page must show `connecting` and poll; it must not assume that keys have already arrived.
- Require `key_permissions === "read_write"`; use read/write because webhook registration and later order-status writes require it.
- Call WooCommerce over HTTPS Basic Authentication with the consumer key as username and consumer secret as password. Do not put either secret in the query string.
- Verify WooCommerce `wc/v3` availability, secure connection, API status, currency, timezone, home/site URL, and versions through the system-status endpoint. Extract approved fields rather than retaining the full system-status response.
- WooCommerce requires WordPress pretty permalinks for these REST routes. Surface a useful connection error when `/wp-json/wc/v3` is unavailable.

Register webhooks before the full pull. This closes the event-loss window; duplicate events during the baseline sync are safe because imports are upserts.

### 22.3 Secret storage decision

Keep store display/configuration in `ConnectedStore` and raw secrets in a one-to-one `StoreCredential` document. `consumer_key`, `consumer_secret`, and webhook `secret` use `select: false`, are removed by serializers, and are accessed only through server-only integration modules.

This owner-directed design does not provide application-level encryption at rest. A MongoDB read compromise exposes credentials with WooCommerce `read_write` access. Redaction from errors, activity logs, API responses, telemetry, backups, and database tooling remains mandatory.

Removing a store pauses its jobs immediately, deletes registered Woo webhooks where credentials still work, and transactionally deletes the store, credentials, attempts, webhook records, Woo products/variations/mappings, customer identities, events, jobs, and checkpoints. Canonical orders remain. Their `source_store_name_snapshot`, customer snapshot, and order-item title/SKU/image/attribute/price snapshots preserve history; only the deleted `woocommerce_variation_id` catalog reference is unset from retained order items.

### 22.4 Required models and indexes

#### ConnectedStore

```ts
{
  display_name: string,
  platform: "woocommerce",
  normalized_url: string,
  status: "connecting" | "syncing" | "active" | "paused" |
          "auth_error" | "sync_error" | "disconnected",
  is_active: boolean, // whether this store may process order webhooks
  public_webhook_key: string,
  currency: string,
  timezone: string,
  wc_version?: string,
  wp_version?: string,
  api_version: "wc/v3",
  credential_id: ObjectId,
  initial_sync: {
    products: "pending" | "running" | "complete" | "failed",
    orders: "webhook_only"
  },
  product_last_sync_at?: Date,
  order_last_sync_at?: Date,
  last_webhook_at?: Date,
  last_reconciled_at?: Date,
  last_error_code?: string,
  last_error_message?: string
}
```

Indexes:

```text
unique {platform, normalized_url}
unique {public_webhook_key}
{status, platform}
{is_active, platform}
```

The current repository is single-tenant. Do not add an owner field that gives a false impression of tenant isolation. If organizations are introduced later, `organization_id` must be added consistently to stores, external catalog records, mappings, events, jobs, and authorization queries.

#### StoreConnectionAttempt and StoreCredential

`StoreConnectionAttempt` contains token hash, intended normalized URL, initiating admin, pending store ID, status, expiry, and consumed time. `StoreCredential` contains raw consumer key/secret fields excluded from normal selection, plus Woo key ID, permissions, verified time, and rotation/revocation timestamps.

Indexes:

```text
StoreConnectionAttempt: unique {token_hash}; TTL {expires_at}
StoreCredential:        unique {connected_store_id}
```

#### StoreWebhook

Keep a record per registered topic:

```ts
{
  connected_store_id: ObjectId,
  topic: string,
  external_webhook_id: string,
  delivery_url: string,
  secret: string, // raw, select: false
  status: "active" | "paused" | "disabled" | "missing",
  last_delivery_at?: Date,
  last_verified_at?: Date
}
```

Indexes:

```text
unique {connected_store_id, topic}
unique {connected_store_id, external_webhook_id}
```

#### External catalog mirror

The UI may call this area "WooCommerce Products", but use platform-neutral persistence so Shopify does not require a second catalog architecture:

- `WooCommerceProduct`: store, external product ID, name, slug, type, Woo status, local `is_active`, SKU, permalink, images, prices, stock flags, category snapshots, external modified GMT, raw payload, payload hash, archived time.
- `WooCommerceVariation`: store, parent WooCommerce-product ID, external product ID, external variation ID, stable `external_item_key`, SKU, global unique ID/barcode, attributes, images, prices, stock flags/quantity/status, external modified GMT, raw payload, payload hash, archived time.

For simple WooCommerce products create one sellable `WooCommerceVariation` using `external_item_key = "product:<product_id>"`. For real variations use `external_item_key = "variation:<variation_id>"`. This gives order-line mapping one consistent target because Woo lines use `variation_id = 0` for simple products.

Indexes:

```text
WooCommerceProduct:   unique {connected_store_id, external_product_id}
WooCommerceVariation: unique {connected_store_id, external_item_key}
WooCommerceVariation:        {connected_store_id, sku}
WooCommerceVariation:        {connected_store_id, external_modified_gmt}
```

`WooCommerceProductMapping` should reference the sellable `WooCommerceVariation` and the internal `ProductVariant`; it is a mapping, not the external product copy. Product deletion webhooks archive these records and mappings rather than physically deleting them.

#### Canonical Order changes

Add fields equivalent to:

```ts
{
  customer?: ObjectId,
  customer_snapshot: {
    external_customer_id?: string,
    name?: string,
    phone?: string,
    email?: string,
    billing_address?: object,
    shipping_address?: object
  },
  source_channel: "internal" | "woocommerce" | "shopify" | "custom" | "pos",
  connected_store_id?: ObjectId,
  source_store_name_snapshot?: string,
  external_order_id?: string,
  external_order_number?: string,
  external_order_url?: string,
  woo_status?: string,
  external_created_at?: Date,
  external_updated_at?: Date,
  external_payload_hash?: string,
  currency: string,
  total_tax?: number,
  shipping_tax?: number,
  fee_total?: number,
  refunded_total?: number,
  external_payment_method_id?: string,
  external_payment_method_title?: string,
  external_transaction_id?: string,
  external_date_paid?: Date,
  sync_status: "synced" | "pending" | "needs_review" | "error",
  sync_conflict_reason?: string,
  imported_at?: Date,
  last_synced_at?: Date,
  last_change_origin?: "internal" | "woocommerce_webhook" | "courier"
}
```

Critical index:

```js
{ connected_store_id: 1, external_order_id: 1 }
unique with a partial filter requiring both external fields
```

Keep `invoice_id` as the internal number shown to operators, but replace its collision-prone generator and add a unique index before depending on it as the central reference.

Make the TypeScript `payment_method` reference optional to match the current Mongoose schema. Preserve the Woo gateway ID/title even when no internal `PaymentMethod` mapping exists; never create internal payment-method documents implicitly from untrusted external text.

#### Canonical OrderItem changes

Make `product_variant_id` optional and add:

```ts
{
  external_line_item_id?: string,
  external_product_id?: string,
  external_variation_id?: string,
  external_item_key?: string,
  woocommerce_variation_id?: ObjectId,
  mapping_status: "mapped" | "unmapped" | "conflict" | "ignored",
  product_title_snapshot: string,
  variant_title_snapshot?: string,
  sku_snapshot?: string,
  selected_attributes_snapshot?: object[],
  image_snapshot?: string,
  currency: string,
  unit_price: number,
  subtotal: number,
  subtotal_tax?: number,
  grand_total: number,
  total_tax?: number,
  discount_total?: number
}
```

Add unique `{order_id, external_line_item_id}` for external lines with a partial filter. Do not require an internal product reference merely to display or retain an external order.

#### IntegrationEvent, IntegrationJob, and SyncCheckpoint

For inbound Woo webhooks, derive the idempotency key from:

```text
connected_store_id + X-WC-Webhook-ID + X-WC-Webhook-Delivery-ID + payload_hash
```

Store the topic, resource ID, **exact raw request body**, parsed payload, payload hash, selected Woo headers, receive time, processing status, attempt count, and error fields. Persist the raw bytes before asynchronous processing and retain them even when parsing or later normalization fails. Including the payload hash prevents an invalid body from reserving a legitimate Woo delivery identity. If a delivery ID is absent, use a deterministic fallback key from store, topic, external resource ID, and payload hash.

Use BullMQ on Redis for scheduling, concurrency, delayed execution, retries, exponential backoff, and stalled-job recovery. Run BullMQ workers as separate long-lived processes; never start untracked work from a Next.js request.

MongoDB remains authoritative through an `IntegrationJob` transactional outbox/audit record. An API transaction first commits the domain change and a deterministic pending outbox record. After commit, the producer publishes a BullMQ job containing only the Mongo record ID. A worker reloads the full record and referenced event from MongoDB before processing. A worker-startup and periodic dispatcher republishes pending outbox records if Redis was unavailable or the producer crashed between Mongo commit and queue publication.

This is deliberately at-least-once delivery. Every product/order mutation must therefore be idempotent through store-scoped external IDs, payload-version guards, and unique indexes. Redis never stores Woo credentials, webhook secrets, or raw payload bodies.

Use ioredis for cache-aside reads. Cache values are disposable and must have bounded TTLs; MongoDB remains the source of truth. Invalidate affected keys after successful mutations, tolerate cache failures by reading MongoDB, and never cache credentials or webhook secrets. The connected-store list starts with a 30-second cache; catalog/search caches can be added only with explicit keys, TTLs, and invalidation ownership.

Use one Redis connection configured by `REDIS_URL` for both BullMQ and cache-aside reads. Enable persistence and set `maxmemory-policy=noeviction`; the queue durability requirement takes precedence over cache eviction behavior.

Use a different `REDIS_URL` for development, staging, and production. BullMQ and cache keys use one stable application namespace so the web process and standalone worker cannot diverge because of process-specific `NODE_ENV` values.

### 22.5 Initial product synchronization

After credential validation and webhook registration:

1. Create a durable `catalog_full_sync` job with one job idempotency key per store/sync generation.
2. Read `GET /wp-json/wc/v3/products` in pages of at most 100 and follow `X-WP-TotalPages`.
3. Upsert each `WooCommerceProduct` by store and external product ID.
4. For variable products, page through `GET /products/<product_id>/variations` and upsert every `WooCommerceVariation`.
5. For simple products, build the synthetic sellable `WooCommerceVariation` described above.
6. Archive local external records not seen in the completed full-sync generation. Never archive from a partially failed run.
7. Attempt mappings in order: existing mapping, exact unique SKU, exact unique barcode/global ID, then manual review. Title matching can suggest but cannot commit a mapping.
8. Record page checkpoints and counts so a failed sync can resume and an operator can see progress.

Webhook handling for `product.created` and `product.updated` refetches the product and all of its variations before upsert. `product.deleted` archives the external catalog record. A periodic modified-time reconciliation covers missed webhooks and variation/plugin behavior.

### 22.6 Webhook registration and receipt

Create these six core webhooks through `POST /wp-json/wc/v3/webhooks`:

```text
order.created
order.updated
order.deleted
product.created
product.updated
product.deleted
```

Do not rely on a non-core `variation.updated` topic. Refetch all variations when a parent product changes and use reconciliation as the safety net.

Webhook creation must be idempotent: list the store's webhooks, adopt/update one whose topic and exact delivery URL belong to this application, create missing topics, and record external webhook IDs. Never delete unrelated merchant webhooks.

Receipt rules:

1. Resolve the store by the unguessable public webhook key in the route.
2. Read the exact raw request bytes before JSON transformation.
3. Calculate Base64 HMAC-SHA256 with that webhook's secret and compare with `X-WC-Webhook-Signature` using a timing-safe comparison and length guard.
4. Validate source/topic/webhook ID against `StoreWebhook` and the connected store.
5. Insert `IntegrationEvent` under its unique delivery key with the exact raw payload bytes, parsed payload when valid, payload hash, and selected Woo headers.
6. Return HTTP 202 immediately for a valid new or duplicate delivery.
7. Let the worker normalize and upsert; never send SMS, call couriers, mutate stock, or call Woo again in the receipt request.

WooCommerce disables a webhook after five consecutive non-2xx deliveries. The reconciliation worker must periodically inspect registered webhook statuses, alert on `disabled`, and repair only webhooks owned by this application.

### 22.7 Order import and transaction boundary

The event payload is useful, but the worker should normally refetch `GET /orders/<id>` to obtain the current complete representation. This naturally collapses bursts of older update events into the latest state.

Normalize strings representing money into numbers only at the adapter boundary and validate precision/currency. For a Woo order, Woo's signed REST response is authoritative for the historical sale amounts; do not recalculate it using today's internal product price.

Within one MongoDB transaction:

1. Upsert/link `ExternalCustomerIdentity` for a registered Woo customer.
2. Link an internal Customer by identity or exact normalized phone when safe. Do not run the public storefront limiter, fraud check, coupon award, SMS, or IVR code.
3. Upsert Order by connected store and external order ID.
4. Upsert OrderItems by order and external line ID, retaining all snapshots.
5. Resolve mappings and set `sync_status`.
6. Append external payment/refund assertions idempotently.
7. Mark the IntegrationEvent processed after the canonical transaction commits.
8. Insert outbox jobs for allowed post-commit work.

The MongoDB deployment must support transactions (normally a replica set). External API calls happen before or after the short database transaction, never while holding it open.

WooCommerce order ingestion is webhook-only. Initial connection registers order webhooks but performs no historical order pull. There is no manual or scheduled Woo order synchronization and no order API fetch in response to a webhook. A verified `order.created` event creates the canonical order directly from its durably stored payload. A verified `order.updated` event may update only an order that already exists for the same store and external ID; it must never introduce an unknown historical order. The importer additionally rejects create payloads whose order creation time predates the store's `connected_at` timestamp.

Order availability is independent of connection health. `ConnectedStore.is_active = false` acknowledges and durably records order webhooks but marks them ignored; product create/update/delete webhooks and catalog reconciliation continue normally. New `order.created` events are also ignored atomically when any referenced Woo product is missing, archived, or has local `is_active = false`. Once an order has entered the canonical order table, later order updates continue while the store is active even if a product is subsequently disabled. This prevents partial orders while preserving the lifecycle of already-accepted orders.

The commerce administration page exposes separate Stores and Products tables. Store actions control order availability, manual catalog sync, and removal. Product actions control local order eligibility and can update title/effective price through WooCommerce; the returned Woo payload is then persisted locally. Variable-product prices remain variation-owned, so the parent editor changes only their title.

### 22.8 Customer policy

Customer resolution order:

1. Existing `(store, external_customer_id)` identity for registered users.
2. Exact normalized phone match when a valid phone exists.
3. Otherwise leave `Order.customer` null and preserve `customer_snapshot`.

Do not merge on display name. Do not automatically merge on email alone in v1. Do not overwrite an existing Customer's canonical name, phone, email, tags, block state, offers, or addresses from a webhook. An order without the contact data required by the courier remains visible but is marked `needs_review` before fulfillment.

### 22.9 Status and ownership policy

WooCommerce and Holy Gift statuses are not the same state machine. Store the WooCommerce value on the canonical order as `woo_status` rather than the generic name `external_status`. Every newly received Woo order starts with internal `order_status: pending`, exactly like an order placed through the Holy Gift storefront. A Woo status must never skip or advance the central lifecycle.

First-time order mapping:

| Woo status     | Initial internal status | Payment interpretation                                       | Review rule                                         |
| -------------- | ----------------------- | ------------------------------------------------------------ | --------------------------------------------------- |
| `pending`      | `pending`               | unpaid unless payment evidence says otherwise                | none                                                |
| `on-hold`      | `pending`               | preserve assertion                                           | retain Woo state separately                         |
| `processing`   | `pending`               | derive independently; do not mark COD paid from status alone | retain Woo state separately                         |
| `completed`    | `pending`               | preserve assertion                                           | needs review; no side effects                       |
| `cancelled`    | `pending`               | preserve assertion                                           | needs review; no stock restoration on import        |
| `failed`       | `pending`               | failed/unpaid                                                | needs review                                        |
| `refunded`     | `pending`               | `refunded`                                                   | needs review; refund does not prove physical return |
| `trash`        | `pending`               | preserve                                                     | archived/needs review                               |
| custom/unknown | `pending`               | preserve                                                     | needs review                                        |

Payment mapping is independent of order-status mapping. Derive the external assertion from fields such as `date_paid`, transaction ID, refunded totals, and the configured gateway policy. In particular, a Woo COD order in `processing` must not erase the amount that Holy Gift still expects the courier/customer to pay.

After the order enters central operations, webhooks update the external snapshot and `woo_status` only. They never change the internal `order_status`. Confirmation, processing, courier submission, delivery, cancellation, completion, and return transitions must go through the same central commands used for Holy Gift storefront orders. External cancellation, completion, failure, refund, or trash states may create review information, but they must not silently transition the central lifecycle, restore stock, pay an order, or cancel a parcel. Older `date_modified_gmt` values never overwrite a newer stored external snapshot.

Most importantly, webhook imports must suppress storefront side effects. Imported orders must not send completion SMS, increment customer metrics twice, auto-collect due amounts, or change stock.

### 22.10 External order edits

Use this mutability policy:

| Internal stage                                         | Address/items/totals from Woo                       | External cancellation                        | Result                                       |
| ------------------------------------------------------ | --------------------------------------------------- | -------------------------------------------- | -------------------------------------------- |
| `pending`, `not_responding`, `hold` with no allocation | Apply newer snapshot transactionally                | Preserve in `woo_status`; do not auto-cancel | Normal data sync; central status unchanged   |
| `processing` or `confirmed` before allocation          | Configurable; default review for item/total changes | Preserve in `woo_status`; require review     | Possible review; central status unchanged    |
| `in_courier`, `delivered`, `completed`, return states  | Never overwrite operational data                    | Preserve in `woo_status`; require review     | Update external snapshot and create conflict |

Customer notes and non-operational metadata may still refresh when safe. Every rejected external change must remain visible with before/after hashes and a reason; do not merely drop the webhook.

### 22.11 Inventory boundary

During the inbound Woo MVP:

- Product/variation stock from Woo is a channel snapshot, not `ProductVariant.stock`.
- Importing an order does not deduct or restore internal stock.
- Existing central fulfillment may use the present courier-time deduction only for fully mapped items, but enabling this for Woo should be treated as an interim compatibility mode and monitored for duplicate deductions.
- Unmapped/conflicted lines block automatic inventory effects.
- Product webhooks do not overwrite internal stock.

Before making the central system the inventory authority, introduce the planned `InventoryReservation` and `StockMovement` ledger and route **all** existing single, bulk, stream, cancel, and return paths through it. Otherwise adding Woo inventory push will amplify the current double-deduction/restoration risks across every store.

### 22.12 Outbound WooCommerce behavior

Do not echo every internal status. Use an outbox and compare the desired Woo state with the latest external snapshot before sending:

| Internal event                       | Woo core action                                               |
| ------------------------------------ | ------------------------------------------------------------- |
| Confirmed/processing                 | Usually `processing`; no request when Woo already has it      |
| Hold                                 | `on-hold`, only if enabled for the store                      |
| In courier                           | No new core fulfillment status; leave `processing`            |
| Delivered/completed                  | Update order to `completed`                                   |
| Cancelled before shipment            | Update to `cancelled`                                         |
| Returned/partially returned/refunded | Manual in v1; payment refund and physical return are separate |

Attach an internal mutation/version marker in namespaced order metadata where possible, store the outbound request hash and response, and make the operation idempotent. The resulting `order.updated` webhook is expected: it should update the mirror, recognize no new desired transition, and stop without another outbound write.

WooCommerce core does not define a universal tracking shipment object. Store courier/tracking internally. Add outbound tracking only through a named, versioned adapter for a specific merchant plugin; never write guessed meta keys.

### 22.13 Service and route boundaries

Recommended server-only modules:

```text
integrations/core/credential-vault
integrations/core/job-repository
integrations/core/event-repository
integrations/core/canonical-order-importer
integrations/core/order-command-service
integrations/woocommerce/client
integrations/woocommerce/adapter
integrations/woocommerce/auth-service
integrations/woocommerce/webhook-service
integrations/woocommerce/catalog-sync
integrations/woocommerce/order-sync
```

Recommended API responsibilities:

```text
POST /api/admin/connected-stores/woocommerce/connect
     Validate URL, create pending store/attempt, return authorize URL

POST /api/integrations/woocommerce/auth/callback
     One-time callback receiving generated keys; store raw and enqueue validation

GET  /admin/integrations/woocommerce/return
     Browser landing page/state display; never receives credentials

POST /api/integrations/woocommerce/webhooks/:publicStoreKey
     Raw-body signature verification, durable event insert, HTTP 202

GET  /api/admin/connected-stores
GET  /api/admin/connected-stores/:id
POST /api/admin/connected-stores/:id/sync
POST /api/admin/integration-events/:id/retry
DELETE /api/admin/connected-stores/:id
     Remove the connection and integration/catalog data; preserve canonical orders
```

All admin routes use existing authentication and explicit integration permissions. Callback and webhook routes are intentionally public but authenticate cryptographically and never accept an admin identity from request JSON.

### 22.14 Worker, retries, and webhook recovery

Run `pnpm worker:integrations` as a separate long-lived deployment process. BullMQ owns job locks, concurrency, retries, backoff, delayed jobs, and stalled-job recovery. The worker periodically dispatches pending Mongo outbox records and uses deterministic BullMQ job IDs derived from the outbox idempotency key.

The API-side Queue connection must fail quickly when Redis is unavailable; committing the Mongo outbox is still sufficient for acceptance because the dispatcher will publish later. Worker connections use `maxRetriesPerRequest: null` so they wait for Redis recovery. Handle Redis errors and gracefully close workers during deployment shutdown.

Suggested retry classes:

```text
429                         honor Retry-After, then backoff
408/5xx/network timeout     exponential backoff + jitter
401/403                     stop jobs; store -> auth_error; notify admin
404 external product        reconcile archive state
signature failure           reject, no retry
schema/currency error       needs_review, no blind retry
mapping conflict            needs_review, resume after operator action
```

Do not schedule Woo order reconciliation and do not call the Woo orders API. Recover order processing from the durable MongoDB `IntegrationEvent` and `IntegrationJob` records, with BullMQ retries and dead-letter visibility. Alert when `last_webhook_at` is stale or an owned Woo webhook becomes inactive. Product reconciliation can run periodically, and a manual full product sync remains available.

### 22.15 Delivery sequence

Implement WooCommerce in these pull-request-sized stages:

1. **Safety prerequisites:** fix/order-isolate side effects, add internal invoice uniqueness, restrict raw credential access, and verify Mongo transaction support.
2. **Integration foundation:** models, partial unique indexes, server-only credential repository, adapter interface, Mongo transactional outbox/event audit, BullMQ/ioredis infrastructure, and separate worker.
3. **Connection flow:** store selector, URL validation/SSRF defenses, one-time Woo authorization callback, connection status UI, and disconnect.
4. **Catalog mirror:** webhooks, full product/variation import, incremental sync, archive semantics, mapping UI, and progress/error reporting.
5. **Inbound orders:** post-connection order webhooks only, canonical transaction, customer policy, one order table columns/filters, and duplicate/stale-event tests.
6. **Central operations:** make imported orders compatible with the existing detail/courier UI while blocking unsafe unmapped actions; consolidate status commands.
7. **Limited outbound status:** outbox, cancellation/completion push, echo-loop tests, retries, and reconciliation.
8. **Inventory authority:** only after reservations/stock movements replace current endpoint-specific mutations.

The read-only inbound stage is a safety milestone, not the final centralized-order product. The goal is met only when imported Woo orders can move through the canonical command service and the allowed terminal status is reconciled back to their originating store.

### 22.16 Required tests

At minimum automate:

- URL normalization, DNS/private-address rejection, redirect revalidation, and one-time callback expiry/replay.
- Credential field selection, rotation, serializer redaction, API redaction, and log redaction.
- Raw-byte webhook signature verification, invalid signature, duplicate delivery, missing headers, out-of-order update, and five-failure webhook-health alert behavior.
- Multi-page product and variation imports, resume after page failure, simple-product synthetic variant, deletion archive, SKU conflicts, and no-title automapping.
- Same external order ID in two stores, duplicate delivery in one store, guest/no-phone order, unmapped line, custom status, non-BDT order, refund without physical return, and stale payload.
- An `order.created` webhook creates from its stored payload without any Woo order API call; an unknown `order.updated` webhook is acknowledged without creating an order.
- Orders created before `connected_at` are rejected, and no manual, scheduled, initial, or recovery job can pull Woo orders.
- Imported completed/cancelled orders cause no SMS, IVR, coupon award, customer-count, stock, courier, or auto-payment side effects.
- External edit before and after the freeze boundary; cancellation before and after courier submission.
- Outbound completion followed by its echo webhook produces exactly one Woo update.
- Worker crash after API fetch, during transaction, and after commit; each retry converges without duplicate orders/items/events.

### 22.17 Official WooCommerce references

- [WooCommerce REST API overview and requirements](https://developer.woocommerce.com/docs/apis/rest-api/)
- [Authentication and application authorization endpoint](https://developer.woocommerce.com/docs/apis/rest-api/authentication)
- [Current REST API v3 reference](https://developer.woocommerce.com/docs/apis/rest-api/v3/)
- [Orders API](https://developer.woocommerce.com/docs/apis/rest-api/v3/orders/)
- [Products API](https://developer.woocommerce.com/docs/apis/rest-api/v3/products)
- [Product variations API](https://developer.woocommerce.com/docs/apis/rest-api/v3/product-variations/)
- [Webhooks API, headers, signatures, topics, and failure behavior](https://developer.woocommerce.com/docs/apis/rest-api/v3/webhooks/)
- [System status API](https://developer.woocommerce.com/docs/apis/rest-api/v3/system-status/)
- [WordPress REST pagination headers and limits](https://developer.wordpress.org/rest-api/using-the-rest-api/pagination/)
