# Send to Steadfast - Functionality Audit Report

**Date:** 2026-05-19  
**Component:** Order Management System - Courier Integration  
**Feature:** Send to Steadfast Courier Service

---

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Architecture Overview](#architecture-overview)
3. [Data Flow](#data-flow)
4. [Entry Points](#entry-points)
5. [API Layer](#api-layer)
6. [Service Layer](#service-layer)
7. [Webhook Integration](#webhook-integration)
8. [Database Models](#database-models)
9. [Error Handling](#error-handling)
10. [Security & Validation](#security--validation)

---

## Executive Summary

The "Send to Steadfast" functionality allows administrators to submit confirmed orders to Steadfast courier service for delivery. This feature is accessible from two locations:
1. **Order Management Page** - Bulk submission of multiple confirmed orders
2. **Order Details Page** - Single order submission

The system supports multiple Steadfast accounts, automatic stock management, and webhook-based status updates.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           FRONTEND LAYER                                 │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────┐        ┌─────────────────────────────┐ │
│  │  Order Management Page      │        │  Order Details Page         │ │
│  │  (OrderDetailsTable.tsx)    │        │  (OrderSummarySidebar.tsx)  │ │
│  │  - Bulk selection           │        │  - Single order send        │ │
│  │  - Account selection        │        │  - Account selection        │ │
│  │  - Bulk send                │        │  - Individual send          │ │
│  └───────────┬─────────────────┘        └───────────┬─────────────────┘ │
│              │                                      │                     │
│              ▼                                      ▼                     │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │         sendToSteadFast() - Client Action (sendToSteadFast.ts)      │ │
│  │         - Formats order data                                         │ │
│  │         - Calls API endpoint                                         │ │
│  └───────────────────────────────┬─────────────────────────────────────┘ │
└──────────────────────────────────┼───────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           API LAYER                                      │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────────────────┐│
│  │  POST /api/admin/orders/[id]/steadfast                              ││
│  │  (route.ts)                                                          ││
│  │  - Auth validation                                                  ││
│  │  - Order validation (confirmed status, not already sent)            ││
│  │  - Stock management (reduce on success)                             ││
│  │  - Order update (consignment details, status change)                ││
│  │  - Activity logging                                                 ││
│  └─────────────────────────────────────────────────────────────────────┘│
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐│
│  │  GET /api/admin/orders/[id]/steadfast                               ││
│  │  - Check Steadfast status                                           ││
│  │  - Verify if order can be sent                                      ││
│  └─────────────────────────────────────────────────────────────────────┘│
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐│
│  │  GET /api/admin/delivery-partners/active/STEADFAST                  ││
│  │  - Retrieve active Steadfast accounts                               ││
│  └─────────────────────────────────────────────────────────────────────┘│
└──────────────────────────────────┬───────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        SERVICE LAYER                                     │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────────────────┐│
│  │         SteadfastService (steadfast.ts)                              ││
│  │  ┌─────────────────────────────────────────────────────────────────┐││
│  │  │  Credentials Management                                          │││
│  │  │  - Get credentials from database (DeliveryPartnerModel)          │││
│  │  │  - Support multiple accounts                                     │││
│  │  │  - Fallback to legacy credentials                                │││
│  │  └─────────────────────────────────────────────────────────────────┘││
│  │  ┌─────────────────────────────────────────────────────────────────┐││
│  │  │  Order Creation                                                   │││
│  │  │  - Validate order data                                           │││
│  │  │  - Format for Steadfast API                                      │││
│  │  │  - Retry with exponential backoff                                │││
│  │  │  - Multiple auth format attempts                                 │││
│  │  └─────────────────────────────────────────────────────────────────┘││
│  └─────────────────────────────────────────────────────────────────────┘│
└──────────────────────────────────┬───────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   EXTERNAL API (Steadfast)                               │
├─────────────────────────────────────────────────────────────────────────┤
│  POST https://portal.packzy.com/api/v1/create_order                     │
│  - Authentication: Api-Key + Secret-Key headers                         │
│  - Response: consignment_id, tracking_code, status                      │
└─────────────────────────────────────────────────────────────────────────┘
                                   │
                                   │ Webhook Updates
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   WEBHOOK ENDPOINT                                       │
├─────────────────────────────────────────────────────────────────────────┤
│  POST /api/webhook/steadfast                                             │
│  - Receive delivery status updates                                      │
│  - Update order status automatically                                    │
│  - Handle COD changes                                                   │
│  - Auto-complete delivered orders                                       │
│  - Create tracking history records                                      │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow

### 1. Bulk Send Flow (Order Management Page)

```
User Action: Select orders → Click "Send to Steadfast"
    │
    ▼
OrderDetailsTable.tsx
    │
    ├──► Fetch Steadfast accounts (if not already loaded)
    │       │
    │       └──► GET /api/admin/delivery-partners/active/STEADFAST
    │
    ├──► Validate: At least one order selected
    │       │
    │       └──► Filter only confirmed orders
    │
    ├──► Process each order SEQUENTIALLY
    │       │
    │       For each order:
    │       │
    │       ├──► Build steadfastData object
    │       │       │
    │       │       ├──► invoice: order.invoice_id
    │       │       ├──► recipient_name: customer.name
    │       │       ├──► recipient_phone: customer.phone
    │       │       ├──► recipient_address: shipping_address
    │       │       ├──► cod_amount: due_amount
    │       │       ├──► item_description: product list
    │       │       └──► account_id: selected account
    │       │
    │       └──► sendToSteadFast(orderId, steadfastData)
    │               │
    │               └──► POST /api/admin/orders/{orderId}/steadfast
    │                       │
    │                       └──► Return response
    │
    └──► Show success/failure summary
            │
            └──► Refresh page
```

### 2. Single Order Send Flow (Order Details Page)

```
User Action: Click "Send to Steadfast" button
    │
    ▼
OrderSummarySidebar.tsx
    │
    ├──► Fetch Steadfast accounts (if not already loaded)
    │       │
    │       └──► GET /api/admin/delivery-partners/active/STEADFAST
    │
    ├──► Validate account selection
    │
    ├──► Build steadfastData object
    │       │
    │       ├──► invoice: orderData.invoiceId
    │       ├──► recipient_name: orderData.customer.name
    │       ├──► recipient_phone: orderData.customer.phone
    │       ├──► alternative_phone: orderData.customer.alternativePhone
    │       ├──► recipient_email: orderData.customer.email
    │       ├──► recipient_address: orderData.shippingAddress.address
    │       ├──► cod_amount: orderData.pricing.dueAmount
    │       ├──► item_description: products map
    │       ├──► total_lot: products.length
    │       ├──► delivery_type: 0 (home delivery)
    │       └──► account_id: selectedAccountId
    │
    └──► sendToSteadFast(orderData.id, steadfastData)
            │
            └──► POST /api/admin/orders/{orderId}/steadfast
                    │
                    └──► Show success/error toast
                        │
                        └──► Refresh page
```

---

## Entry Points

### 1. Order Management Page
**File:** [`src/features/admin/order-management/orders/components/OrderDetailsTable.tsx`](src/features/admin/order-management/orders/components/OrderDetailsTable.tsx)

**Key Function:** `handleBulkSendToSteadfast()` (lines 829-970)

**Features:**
- Checkbox-based row selection
- Account selection dropdown (when multiple accounts)
- Bulk processing with sequential API calls
- Progress tracking with toast notifications
- Filters to process only confirmed orders
- 500ms delay between requests to avoid rate limiting

**UI Location:** 
```tsx
{query.ref === "confirmed" && (
  <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION}>
    <div>
      <h5>Send to Steadfast</h5>
      {/* Account selector */}
      {/* Send button */}
    </div>
  </StrictUserPermissionsWrapper>
)}
```

### 2. Order Details Page
**File:** [`src/features/admin/order-details/components/OrderSummarySidebar.tsx`](src/features/admin/order-details/components/OrderSummarySidebar.tsx)

**Key Function:** `handleSendToSteadfast()` (lines 286-332)

**Features:**
- Single order submission
- Account selection dropdown (when multiple accounts)
- Shows for confirmed orders only
- Loading state during submission
- Success/error toast notifications

**UI Location:**
```tsx
{["confirmed"].includes(orderData.status.toLowerCase()) && (
  <div className="space-y-3 pt-3 border-t">
    {/* Account selector */}
    {/* Send button */}
  </div>
)}
```

---

## API Layer

### POST /api/admin/orders/[id]/steadfast
**File:** [`src/app/api/admin/orders/[id]/steadfast/route.ts`](src/app/api/admin/orders/[id]/steadfast/route.ts)

**Method:** POST  
**Authentication:** Required (via getServerAuthSession)

**Request Body:**
```typescript
{
  account_id?: string  // Optional: Specific Steadfast account to use
}
```

**Response (Success):**
```json
{
  "status": true,
  "message": "Order successfully sent to Steadfast",
  "data": {
    "consignment_id": 123456,
    "tracking_code": "ABC123",
    "status": "pending",
    "account_id": "...",
    "steadfast_response": {...}
  }
}
```

**Response (Error):**
```json
{
  "status": false,
  "message": "Error description",
  "data": {
    "steadfast_response": {...},
    "order_data": {...}
  }
}
```

**Validations:**
1. User must be authenticated
2. Order must exist
3. Order status must be "confirmed"
4. Order must not already have a steadfast_consignment_id

**Side Effects:**
1. Reduces product variant stock (including combo products)
2. Updates order with:
   - `steadfast_consignment_id`
   - `steadfast_tracking_code`
   - `steadfast_status`
   - `steadfast_sent_at`
   - `steadfast_account_id`
   - `courier` = "steadfast"
   - `courier_inv_id` = tracking code
   - `courier_status` = Steadfast status
   - `order_status` = "in_courier"
   - `courier_submitted_at`
3. Logs activity for audit

### GET /api/admin/orders/[id]/steadfast
**Method:** GET  
**Authentication:** Required

**Response:**
```json
{
  "status": true,
  "message": "Steadfast status retrieved successfully",
  "data": {
    "is_sent_to_steadfast": true,
    "consignment_id": 123456,
    "tracking_code": "ABC123",
    "steadfast_status": "pending",
    "sent_at": "2026-05-19T10:00:00.000Z",
    "order_status": "in_courier",
    "can_send_to_steadfast": false
  }
}
```

### GET /api/admin/delivery-partners/active/STEADFAST
**File:** [`src/app/api/admin/delivery-partners/active/[partnerCode]/route.ts`](src/app/api/admin/delivery-partners/active/[partnerCode]/route.ts)

**Method:** GET  
**Authentication:** Required

**Response:**
```json
{
  "status": true,
  "data": {
    "partner_id": "...",
    "partner_name": "Steadfast",
    "partner_code": "STEADFAST",
    "accounts": [
      {
        "_id": "...",
        "account_name": "Main Account",
        "account_label": "Dhaka",
        "api_key": "...",
        "secret_key": "...",
        "is_active": true
      }
    ]
  }
}
```

---

## Service Layer

### SteadfastService Class
**File:** [`src/lib/delivery/steadfast.ts`](src/lib/delivery/steadfast.ts)

**Base URL:** `https://portal.packzy.com/api/v1`

#### Static Methods

##### getCredentials(accountId?: string)
Retrieves Steadfast credentials from the database.

**Priority:**
1. If `accountId` provided: Use that specific account
2. If active accounts exist: Use first active account
3. Fallback: Legacy credentials (api_key, secret_key on partner document)

**Returns:**
```typescript
{
  apiKey: string,
  secretKey: string,
  accountId?: string,
  accountName?: string
}
```

##### getInstance(accountId?: string)
Creates a new SteadfastService instance with credentials.

##### buildOrderRequest(orderDetails: any)
Builds Steadfast order request from internal order format.

**Mapping:**
| Field | Source |
|-------|--------|
| invoice | orderDetails.invoiceId or orderDetails.id |
| recipient_name | shippingAddress.name or customer.name |
| recipient_phone | formatPhone(shippingAddress.mobile or customer.phone) |
| alternative_phone | formatPhone(shippingAddress.alternativeNumber) |
| recipient_address | shippingAddress.address + district |
| cod_amount | orderSummary.dueAmount or due_amount |
| note | orderSummary.orderNote or note |
| item_description | Products joined with ", " |
| total_lot | Number of products |

##### formatPhone(phone: string)
Formats phone to 11-digit format (removes 880 country code if present).

#### Instance Methods

##### createOrder(orderData: SteadfastOrderRequest)
Creates order in Steadfast.

**Authentication Attempts (in order):**
1. Api-Key + Secret-Key headers
2. Bearer token with colon (`apiKey:secretKey`)
3. Bearer token with space (`apiKey secretKey`)
4. Basic auth (base64 encoded)
5. Direct token (`apiKey:secretKey`)

**Retry Logic:**
- Max 2 retries (3 total attempts)
- Exponential backoff (2s, 4s delays)
- Skips retry for 401, 400, 422 errors

---

## Webhook Integration

### POST /api/webhook/steadfast
**File:** [`src/app/api/webhook/steadfast/route.ts`](src/app/api/webhook/steadfast/route.ts)

Handles incoming status updates from Steadfast.

#### Payload Types

**Delivery Status Notification:**
```typescript
{
  notification_type: "delivery_status",
  consignment_id: number,
  invoice: string,
  cod_amount: number,
  status: "pending" | "delivered" | "cancelled" | "returned" | 
          "in_review" | "damaged" | "hold" | "in_transit" | "rejected",
  delivery_charge: number,
  tracking_message: string,
  updated_at: string
}
```

**Tracking Update Notification:**
```typescript
{
  notification_type: "tracking_update",
  consignment_id: number,
  invoice: string,
  tracking_message: string,
  updated_at: string
}
```

#### Status Mapping

| Steadfast Status | Order Status | Notes |
|------------------|--------------|-------|
| pending | in_courier | |
| delivered | completed | Auto-completes, clears due |
| partial_delivered | partially_returned | |
| cancelled | cancelled | |
| returned | returned | |
| partial_returned | partially_returned | |
| damaged | damaged | |
| hold | in_courier | |
| in_transit | in_courier | |
| rejected | returned | Customer refused |
| in_review | pending_return/in_courier | Based on previous status |

#### Side Effects

**On Delivered:**
- Marks order as completed
- Clears due amount (adds to paid)
- Sets completed_at, delivered_at timestamps
- Increments customer's total_completed_order

**On Returned/Partial Returned/Damaged/Rejected:**
- Updates order status
- Sets appropriate timestamps
- Does NOT clear due amount (COD needs recovery)
- Does NOT increment completed_orders

**Always:**
- Updates steadfast_status and courier_status
- Creates TrackingHistory record
- Sets cod_change flag (except for in_review)

---

## Database Models

### Order Model Fields Related to Steadfast

```typescript
{
  steadfast_consignment_id: number,      // Steadfast consignment ID
  steadfast_tracking_code: string,       // Tracking code
  steadfast_status: string,              // Status from Steadfast
  steadfast_sent_at: Date,               // When sent to Steadfast
  steadfast_account_id: string,          // Account used (ref)
  
  courier: string,                       // Set to "steadfast"
  courier_inv_id: string,                // Tracking code
  courier_status: string,                // Mirrors steadfast_status
  courier_submitted_at: Date,            // Same as steadfast_sent_at
  
  cod_change: boolean,                   // COD changed by Steadfast
  cod_changed_at: Date,                  // When COD was changed
}
```

### Delivery Partner Model

```typescript
{
  partner_code: "STEADFAST",
  name: "Steadfast",
  api_key: string,                       // Legacy credentials
  secret_key: string,                    // Legacy credentials
  
  accounts: [{
    account_name: string,
    account_label: string,
    api_key: string,
    secret_key: string,
    is_active: boolean
  }]
}
```

### Tracking History Model

```typescript
{
  order_id: ObjectId,
  consignment_id: number,
  notification_type: string,
  status: string,
  tracking_message: string,
  updated_at: Date,
  raw_payload: object
}
```

---

## Error Handling

### Client-Side Errors

| Error | Condition | User Message |
|-------|-----------|--------------|
| No selection | selectedRows.length === 0 | "Please select at least one order" |
| No confirmed orders | No confirmed orders in selection | "No confirmed orders selected..." |
| No account selected | Multiple accounts, none selected | "Please select a Steadfast account" |
| No accounts available | No active accounts found | "No active Steadfast accounts found..." |

### API Errors

| HTTP Status | Condition | Message |
|-------------|-----------|---------|
| 401 | Not authenticated | "Unauthorized" |
| 404 | Order not found | "Order not found" |
| 400 | Order not confirmed | "Order must be confirmed before sending..." |
| 400 | Already sent | "Order has already been sent to Steadfast" |
| 504 | Timeout | "Steadfast API request timed out..." |
| 500 | Other errors | Error message from Steadfast API |

### Steadfast API Errors

The system handles detailed validation errors from Steadfast:
```typescript
{
  status: 422,
  message: "Validation failed",
  errors: {
    "recipient_phone": ["The recipient phone field is required."],
    "recipient_address": ["The recipient address field is required."]
  }
}
```

These are formatted and displayed to the user.

---

## Security & Validation

### Authentication
- All API endpoints require active session
- Verified via `getServerAuthSession()`

### Authorization
- Order Management: `PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION`
- Order Details: No specific permission (inherits page access)

### Input Validation
1. **Phone Validation:** Must be 11 digits after formatting
2. **Address Validation:** Max 250 characters
3. **Name Validation:** Max 100 characters
4. **COD Amount:** Must be non-negative number
5. **Invoice:** Alphanumeric with underscore/hyphen only

### Stock Management
- Stock is reduced **only after successful Steadfast response**
- Handles combo products (reduces stock for all combo components)
- Negative stock allowed (can go below zero)
- All stock changes logged with activity records

### Activity Logging
All Steadfast operations are logged:
```typescript
{
  userId: string,
  role: string,
  actionType: "update",
  entityType: "Order",
  entityId: string,
  description: string,
  metadata: {
    orderId, consignment_id, tracking_code, 
    steadfast_status, order_status, account_id
  }
}
```

---

## Permissions

| Permission | Description |
|------------|-------------|
| `ORDER.BULK_COURIER_SUBMISSION` | Bulk send to courier from order management |
| `ORDER.PRINT_SELECTED` | Print selected orders |
| `ORDER.PRINT_BARCODE` | Print barcodes |
| `ORDER.EXPORT_ORDER_DATA` | Export order data |
| `ORDER.ORDER_SEND_SMS` | Send SMS to customers |
| `SETTINGS.GENERAL` | IVR calls |

---

## Related Files

| File | Purpose |
|------|---------|
| [sendToSteadFast.ts](src/features/admin/order-details/actions/sendToSteadFast.ts) | Client-side action functions |
| [route.ts](src/app/api/admin/orders/[id]/steadfast/route.ts) | API endpoint for sending orders |
| [steadfast.ts](src/lib/delivery/steadfast.ts) | Steadfast service class |
| [route.ts](src/app/api/webhook/steadfast/route.ts) | Webhook endpoint |
| [OrderDetailsTable.tsx](src/features/admin/order-management/orders/components/OrderDetailsTable.tsx) | Order management UI |
| [OrderSummarySidebar.tsx](src/features/admin/order-details/components/OrderSummarySidebar.tsx) | Order details UI |
| [deliveryPartners.schema.ts](src/features/admin/deliveryPartners/schema/deliveryPartners.schema.ts) | Delivery partner model |

---

## Notes

1. **Sequential Processing:** Bulk sends are processed sequentially with 500ms delays to avoid rate limiting
2. **Account Selection:** When multiple accounts exist, user must select one. With single account, it's auto-selected
3. **Stock Management:** Stock reduction happens after successful Steadfast API response
4. **Combo Products:** Stock is reduced for all products in a combo
5. **Negative Stock:** System allows negative stock values
6. **Webhook Auto-Complete:** Delivered orders are automatically marked as completed with due clearance
7. **Status Persistence:** Steadfast status is stored in both `steadfast_status` and `courier_status`
8. **Legacy Support:** System supports both legacy credentials (on partner doc) and new accounts array
