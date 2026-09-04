# Deferred Fulfillment Hardening Backlog

**Recorded:** 2026-08-22  
**Status:** Explicitly deferred; complete before production-scale external-channel fulfillment

This note preserves the Steadfast/WooCommerce fulfillment audit requested before the Shopify implementation began. These items are not part of the Shopify connector delivery unless they are also required for basic channel compatibility.

## Release blockers

1. Authenticate the Steadfast webhook with its configured Bearer token.
2. Save raw Steadfast webhook bytes and headers before processing.
3. Deduplicate courier deliveries and reject stale/out-of-order status events.
4. Match courier events against `steadfast_consignment_id` and `steadfast_invoice_id`, requiring consistent identifiers.
5. Replace timestamp-generated retry invoices with a stable invoice persisted before the first courier request.
6. Add a durable fulfillment attempt/outbox and an atomic submission claim to prevent duplicate parcels.
7. Consolidate single, bulk, and stream courier submission into one fulfillment service.
8. Move bulk fulfillment to BullMQ/Redis; remove process-local job state.
9. Block fulfillment for `needs_review`, invalid address/phone, cancelled/refunded external orders, and unmapped order items.
10. Make stock allocation/reversal idempotent through an immutable stock-movement ledger.

## Lifecycle consistency

1. Route courier status changes through the same central transition service used by admin actions.
2. Prevent duplicate `delivered` events from regressing `completed` orders.
3. Define explicit return-in-transit, received, inspected, and restocked states.
4. Make cancellation and return stock compensation conditional on a prior allocation.
5. Handle Steadfast approval-pending statuses explicitly.
6. Correct COD-change detection so ordinary pending/hold updates do not enter the COD-change queue.
7. Persist `steadfast_account_id` and add unique courier identifier indexes.

## Security and operations

1. Remove courier secrets and secret fragments from API responses and logs.
2. Enforce courier permissions server-side on single and bulk submission endpoints.
3. Authenticate and authorize SSE progress access by job owner.
4. Add reconciliation after timeouts before retrying a non-idempotent courier create request.
5. Add integration tests for duplicate submissions, duplicate/out-of-order webhooks, guest orders, unmapped products, refunds, cancellations, and returns.

## Compatibility defects retained from the audit

- Unmapped external items can enter courier flow without reducing central inventory.
- Stock, courier creation, and order updates are not one recoverable workflow.
- External guest orders require snapshot fallbacks in every order/courier/reporting view.
- Public phone tracking must query `customer_snapshot.phone` when no internal Customer exists.
- External cancelled/refunded orders must remain review-blocked rather than becoming normal COD parcels.
