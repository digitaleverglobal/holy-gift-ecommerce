# Steadfast Webhook Status Updates - Summary

**Last Updated:** 2026-05-23
**Webhook Endpoint:** `/api/webhook/steadfast`

---

## Overview

Steadfast courier service sends automated webhook notifications to your app when delivery status changes occur. This document explains what status updates are received, how they affect your application, and where these changes are visible.

---

## Webhook Endpoint

### URL
```
POST /api/webhook/steadfast
```

### File Location
[`src/app/api/webhook/steadfast/route.ts`](../src/app/api/webhook/steadfast/route.ts)

---

## Steadfast Status Types Received

### 1. Delivery Status Notification (`delivery_status`)

Complete status update including delivery status, COD amount, and delivery charge.

```typescript
{
  notification_type: "delivery_status",
  consignment_id: number,
  invoice: string,
  cod_amount: number,
  status: "pending" | "delivered" | "partial_delivered" | "cancelled" |
          "unknown" | "in_review" | "returned" | "partial_returned" |
          "damaged" | "hold" | "in_transit" | "rejected",
  delivery_charge: number,
  tracking_message: string,
  updated_at: string
}
```

### 2. Tracking Update Notification (`tracking_update`)

Location/tracking update only (no status change).

```typescript
{
  notification_type: "tracking_update",
  consignment_id: number,
  invoice: string,
  tracking_message: string,
  updated_at: string
}
```

---

## Status Mapping: Steadfast → Order Status

| Steadfast Status | Order Status | Description |
|------------------|--------------|-------------|
| `pending` | `in_courier` | Order picked up by courier |
| `delivered` | `completed` | **Auto-complete triggers** |
| `partial_delivered` | `partially_returned` | Partial delivery treated as partial return |
| `cancelled` | `cancelled` | Order cancelled by courier |
| `returned` | `returned` | Order returned to sender |
| `partial_returned` | `partially_returned` | Partial return |
| `damaged` | `damaged` | Package damaged during transit |
| `hold` | `in_courier` | Delivery on hold |
| `in_transit` | `in_courier` | Package in transit |
| `rejected` | `returned` | Customer refused to accept |
| `in_review` | `pending_return` or `in_courier` | Return initiated (context-dependent) |
| `unknown` | `in_courier` | Default fallback |

---

## Database Changes by Status

### Fields Always Updated (for any notification)

```typescript
{
  steadfast_status: string,        // Raw status from Steadfast
  courier_status: string,          // Same as steadfast_status
  updated_at: Date,                // Last update timestamp
}
```

### Additional Fields by Status

#### `delivered` (Auto-complete)
```typescript
{
  order_status: "completed",
  completed_at: Date,
  delivered_at: Date,
  paid_amount: previousPaid + dueAmount,  // Due cleared
  due_amount: 0,                          // Due cleared
  cod_change: true,
  cod_changed_at: Date,
}
```
**Also:** Increments customer's `total_completed_order` count

#### `cancelled`
```typescript
{
  order_status: "cancelled",
  cancelled_at: Date,
  courier_charge_to_me: delivery_charge,
  cod_change: true,
  cod_changed_at: Date,
}
```

#### `returned`
```typescript
{
  order_status: "returned",
  returned_at: Date,
  courier_charge_to_me: delivery_charge,
  cod_change: true,
  cod_changed_at: Date,
}
```

#### `partial_returned`
```typescript
{
  order_status: "partially_returned",
  partially_returned_at: Date,
  courier_charge_to_me: delivery_charge,
  cod_change: true,
  cod_changed_at: Date,
}
```

#### `damaged`
```typescript
{
  order_status: "damaged",
  damaged_at: Date,
  courier_charge_to_me: delivery_charge,
  cod_change: true,
  cod_changed_at: Date,
}
```

#### `in_review`
```typescript
{
  order_status: "pending_return" or "in_courier",
  pending_return_initiated_at: Date,
  courier_charge_to_me: delivery_charge,
  // Note: cod_change is NOT set for in_review
}
```

---

## Tracking History

Every webhook notification creates a tracking history record:

```typescript
{
  order_id: ObjectId,
  consignment_id: number,
  notification_type: "delivery_status" | "tracking_update",
  status: string,              // Steadfast status
  tracking_message: string,    // Message from Steadfast
  updated_at: Date,
  raw_payload: object          // Complete webhook payload
}
```

**Model:** `TrackingHistoryModel`
**Schema:** [`src/features/admin/orders/schema/trackingHistorySchema.ts`](../src/features/admin/orders/schema/trackingHistorySchema.ts)

---

## COD Change Tracking

The webhook tracks when Steadfast modifies COD amounts:

| Status | `cod_change` | `cod_changed_at` | Reason |
|--------|--------------|-----------------|--------|
| `in_review` | `false` (unchanged) | Not set | Order under review, COD not finalized |
| All other statuses | `true` | Current timestamp | COD amount finalized/changed |

---

## Special Behaviors

### 1. Auto-Complete on Delivery

When `status = "delivered"` AND current `order_status = "in_courier"`:

1. Order status changes to `completed`
2. Due amount is cleared (added to paid_amount)
3. `completed_at` and `delivered_at` timestamps set
4. Customer's `total_completed_order` incremented

### 2. Returned Orders (No Due Clearance)

For `returned`, `partial_returned`, `damaged`, `rejected`:

- Order is **NOT** marked as completed
- Due amount is **NOT** cleared (COD needs to be recovered)
- Customer's `total_completed_order` is **NOT** incremented

### 3. Stock Management Note

The webhook handler **does NOT** manage stock. Stock reduction happens when the order is initially sent to Steadfast via:
- `POST /api/admin/orders/[id]/steadfast`
- Function: `reduceStockForOrder()` in [`src/lib/services/stockService.ts`](../src/lib/services/stockService.ts)

---

## Where Status Changes Are Visible

### Admin Panels

| Location | File | Purpose |
|----------|------|---------|
| Order Management | [`OrderDetailsTable.tsx`](../src/features/admin/order-management/orders/components/OrderDetailsTable.tsx) | Lists orders with steadfast_status |
| Order Details | [`OrderDetailsTable.tsx`](../src/features/admin/orders/components/OrderDetailsTable.tsx) | Shows full order info with status |
| Return Collection | [`Column.tsx`](../src/features/admin/return-collection/components/Column.tsx) | Shows steadfast_status for returns |
| Fraud Checker | [`OrderHistoryTable.tsx`](../src/features/admin/fraud-checker/components/OrderHistoryTable.tsx) | Displays order history |
| COD Change Management | [`[id]/route.ts`](../src/app/api/admin/order-management/cod-change/[id]/route.ts) | API for COD change approval |

### Customer-Facing

| Location | File | Purpose |
|----------|------|---------|
| Track Order Page | [`TrackMyOrderPage.tsx`](../src/features/client/order-tracking/components/TrackMyOrderPage.tsx) | Shows delivery status to customers |
| Track Order API | [`route.ts`](../src/app/api/track-order/route.ts) | Provides tracking data |

---

## Order Schema: Steadfast Fields

Located in [`orderSchema.ts`](../src/features/admin/orders/schema/orderSchema.ts):

```typescript
{
  // Steadfast delivery fields
  steadfast_consignment_id: number,
  steadfast_tracking_code: string,
  steadfast_status: string,
  steadfast_sent_at: Date,

  // Courier fields (mirrored)
  courier: string,              // Set to "steadfast"
  courier_inv_id: string,       // Tracking code
  courier_status: string,       // Same as steadfast_status
  courier_submitted_at: Date,

  // Delivery completion tracking
  delivered_at: Date,
  completed_at: Date,
  cancelled_at: Date,

  // Return tracking fields
  return_amount: number,
  return_note: string,
  return_processed_by: ObjectId,
  return_processed_at: Date,

  // COD Change tracking
  cod_change: boolean,
  cod_changed_at: Date,
  cod_change_approved: boolean,
  cod_change_approved_at: Date,
  cod_change_approved_by: ObjectId,
}
```

---

## Webhook Flow Diagram

```
┌─────────────────────┐
│   Steadfast Courier │
└──────────┬──────────┘
           │ Webhook POST
           ▼
┌─────────────────────────────────────────┐
│  POST /api/webhook/steadfast            │
│  (route.ts)                             │
└──────────┬──────────────────────────────┘
           │
           ├──► 1. Validate payload
           │        (notification_type, consignment_id, invoice)
           │
           ├──► 2. Find order by consignment_id OR invoice
           │
           ├──► 3. Map Steadfast status → order status
           │
           ├──► 4. Handle special cases
           │        • Delivered: Auto-complete, clear due
           │        • Returned: No due clearance
           │        • COD change tracking
           │
           ├──► 5. Create tracking history record
           │
           ├──► 6. Update order in database
           │
           └──► 7. Return success response
```

---

## Error Handling

The webhook returns appropriate HTTP status codes:

| Status | Condition |
|--------|-----------|
| 200 | Webhook processed successfully |
| 400 | Invalid payload (missing required fields) |
| 404 | Order not found for given consignment/invoice |
| 500 | Internal server error |

All errors are logged with detailed context for debugging.

---

## Related Documentation

- [Steasfast Integration Audit](./STEADFAST_INTEGRATION_AUDIT.md) - Full integration details
- [Order Schema](../src/features/admin/orders/schema/orderSchema.ts) - Database model
- [Stock Service](../src/lib/services/stockService.ts) - Stock management functions

---

## Quick Reference

| What happens when... | Effect |
|----------------------|--------|
| Order delivered | Order → completed, due → 0, customer completed_orders +1 |
| Order returned | Order → returned, due unchanged (needs recovery) |
| Order cancelled | Order → cancelled, timestamps set |
| In review status | Order → pending_return, COD not finalized |
| Any webhook received | Tracking history created, steadfast_status updated |
