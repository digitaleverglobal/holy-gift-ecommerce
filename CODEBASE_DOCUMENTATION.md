# Holy Gift E-Commerce Platform - Complete Technical Documentation

> Generated for engineering team maintenance and extension purposes

---

# Table of Contents

1. [Product Architecture](#1-product-architecture)
2. [Product Variant System](#2-product-variant-system)
3. [Pricing System](#3-pricing-system)
4. [Inventory Management](#4-inventory-management)
5. [Order Creation Flow](#5-order-creation-flow)
6. [Order Lifecycle](#6-order-lifecycle)
7. [Cart System](#7-cart-system)
8. [Payment Integration](#8-payment-integration)
9. [Discount & Coupon System](#9-discount--coupon-system)
10. [API Documentation](#10-api-documentation)
11. [Database Relationships](#11-database-relationships)
12. [Sequence Diagrams](#12-sequence-diagrams)
13. [Business Rules](#13-business-rules)
14. [Architecture Review](#14-architecture-review)

---

# 1. Product Architecture

## 1.1 Product Database Schema

**File**: `src/features/admin/products/schema/product.schema.ts`

### Core Product Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `_id` | ObjectId | Auto | Unique identifier |
| `title` | String (2-200 chars) | Yes | Product name |
| `slug` | String | Yes | URL-friendly identifier |
| `category_id` | ObjectId (ref: Category) | Yes | Associated category |
| `brand` | ObjectId (ref: Brand) | No | Associated brand |
| `subtitle` | String (max 150) | No | Short tagline |
| `short_description` | String (max 500) | No | Brief description |
| `long_description` | String | No | Full description |
| `images` | String[] | No | Array of image URLs |
| `regular_price` | Number (min 0) | Yes | Base price |
| `special_price` | Number (min 0) | No | Sale price (< regular_price) |
| `shipping_weight` | Number (min 0) | No | Weight for shipping |
| `type` | Enum | Yes | "single" \| "combo" \| "raw-material" |
| `status` | Enum | Yes | "active" \| "inactive" |
| `is_campaigned_product` | Boolean | Yes | Campaign participation flag |
| `payment_option` | Enum | Yes | "partial-payment" \| "full-payment" \| "no-payment" |
| `partial_payment_amount` | Number | Conditional | Required when payment_option is "partial-payment" |
| `is_add_to_cart` | Boolean | Yes | Enable cart addition |
| `offer_products` | Object | No | Customer offer configuration |

### Offer Products (Customer Offers)

Embedded subdocument enabling products to grant discounts on other products:

```typescript
offer_products: {
  title: string;
  description?: string;
  offer_type: "percentage" | "value" | "free_delivery";
  value?: number; // Optional for free_delivery
  validity?: number; // Hours
  products: ObjectId[]; // Products the offer applies to
  offer_image?: string;
}
```

### Database Indexes

```typescript
// Performance and query optimization
productSchema.index({ title: 1 });
productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ category_id: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ status: 1 });
productSchema.index({ type: 1 });
productSchema.index({ created_at: -1 });
productSchema.index({ regular_price: 1 });
productSchema.index({ is_campaigned_product: 1 });
productSchema.index({
  title: "text",
  short_description: "text",
  long_description: "text",
}); // Full-text search
```

### Auto-Generated Slug

```typescript
productSchema.pre("save", function (next) {
  if (!this.slug && this.title) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .trim();
  }
  next();
});
```

## 1.2 Product Type System

### Single Products
Standard individual products with variants.

### Combo Products
Bundles of multiple products sold together.
- **Schema**: `src/features/admin/products/schema/productCombo.schema.ts`
- Linked via `type: "combo"`

### Raw Materials
Internal material tracking for manufacturing.
- **Schema**: `src/features/admin/products/schema/manufacture.schema.ts`

## 1.3 Product Status Workflow

| Status | Description | Business Impact |
|--------|-------------|-----------------|
| `active` | Visible and purchasable | Available for cart, search, API |
| `inactive` | Hidden from storefront | Excluded from all customer-facing queries |

**Note**: No soft delete implementation. Products are permanently deleted.

## 1.4 Product APIs

### Admin Product Management

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/admin/products` | GET | List products (paginated, filterable) |
| `/api/admin/products` | POST | Create new product |
| `/api/admin/products/[id]` | GET | Fetch single product |
| `/api/admin/products/[id]` | PUT | Update product |
| `/api/admin/products/[id]` | DELETE | Delete product |
| `/api/admin/products/[id]/status` | PATCH | Update status only |
| `/api/admin/products/[id]/combos` | GET | Get product combos |
| `/api/admin/products/[id]/variants` | GET | Get product variants |

### Client-Facing Product APIs

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/products` | GET | Public product listing |
| `/api/products/[slug]` | GET | Product detail page |
| `/api/products/[slug]/campaigns` | GET | Product campaigns |

## 1.5 Category & Brand Relationships

### Category Schema

**File**: `src/features/admin/categories/schema/categorySchema.ts`

```typescript
{
  title: string;
  slug: string; // Unique
  short_description?: string;
  parent_category?: ObjectId; // Self-reference for hierarchy
  description?: string;
  image_url?: string;
}
```

**Hierarchy Support**: `parent_category` enables nested categories (e.g., Men > Shoes > Sneakers).

### Brand Schema

**File**: `src/features/admin/brands/schema/brand.schema.ts`

```typescript
{
  title: string;
  slug: string; // Unique
  translation?: string; // Localized name
  priority: number; // Sort order
  description?: string;
  image?: string;
  status: "active" | "inactive";
}
```

**Priority Field**: Controls display order in brand listings.

## 1.6 Product Search Implementation

Full-text search via MongoDB text index:

```typescript
productSchema.index({
  title: "text",
  short_description: "text",
  long_description: "text",
});
```

Search queries use `$text` operator for relevance-based results.

---

# 2. Product Variant System

## 2.1 Variant Schema

**File**: `src/features/admin/products/schema/productVariant.schema.ts`

### Variant Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `_id` | ObjectId | Auto | Unique identifier |
| `product_id` | ObjectId (ref: Product) | Yes | Parent product |
| `SKU` | String | Yes | Stock Keeping Unit (unique, uppercase) |
| `regular_price` | Number | Yes | Base price |
| `special_price` | Number | No | Sale price (< regular_price) |
| `stock` | Number | Yes | Available quantity (default 0) |
| `variant_type` | Enum | Yes | "base" \| "variant" |
| `image_url` | String[] | No | Variant-specific images |
| `barcode` | String | No | Barcode (unique, sparse) |
| `unit_price` | Number | Yes | Per-unit cost |
| `product_unit` | String | Yes | Unit name (default: "piece") |
| `shipping_weight` | Number | No | Weight for shipping |
| `is_campaigned_product` | Boolean | Yes | Campaign flag |

### Variant Indexes

```typescript
productVariantSchema.index({ product_id: 1 });
productVariantSchema.index({ SKU: 1 }, { unique: true });
productVariantSchema.index({ barcode: 1 }, { unique: true, sparse: true });
productVariantSchema.index({ stock: 1 });
productVariantSchema.index({ variant_type: 1 });
```

## 2.2 Attribute System

### VariantAttribute Schema

**File**: `src/features/admin/products/schema/variantAttribute.schema.ts`

```typescript
{
  variant_id: ObjectId; // References ProductVariant
  attribute_id: ObjectId; // References Attribute
  attribute_item_id: ObjectId; // References AttributeItem (value)
}
```

**Compound Unique Index**: Prevents duplicate attribute-value assignments per variant.

### Attribute Schema

**File**: `src/features/admin/attributes/schema/attribute.schema.ts`

```typescript
{
  attribute_name: string; // Unique, e.g., "Color", "Size"
}
```

### AttributeItem (Values)

Stored separately but referenced via `attribute_item_id`. Example values: "Red", "Blue" for Color attribute.

## 2.3 Variant Creation Flow

1. Create base variant with `variant_type: "base"`
2. Create attribute items (e.g., Red, Blue for Color)
3. Create variants with `variant_type: "variant"`
4. Link variants to attributes via `VariantAttribute`

## 2.4 Variant Selection Algorithm

**Client-Side**: Frontend sends selected `product_variant_id` with cart/order requests.

**Server-Side**: Validates variant exists and has sufficient stock.

---

# 3. Pricing System

## 3.1 Price Fields

### Product-Level Pricing
- `regular_price`: Base price (required)
- `special_price`: Sale price (optional, must be < regular_price)

### Variant-Level Pricing
- `regular_price`: Variant base price
- `special_price`: Variant sale price
- `unit_price`: Cost per unit

## 3.2 Price Calculation Priority

1. **Special Price** (if set) overrides Regular Price
2. **Coupon Discount** applied after item subtotal
3. **Offer Discount** applied separately
4. **Shipping Charge** added to product total

## 3.3 Payment Calculation Logic (Multi-Product Cart)

**Location**: `src/app/api/order/route.ts` (lines 591-709)

### Algorithm

```typescript
// For each product in cart, check payment_option:
// 1. "full-payment": Entire item total added to advance_payment
// 2. "partial-payment": partial_payment_amount × quantity added to advance_payment
// 3. "no-payment": Item contributes to due_amount only

// If ANY product has full or partial payment:
advance_payment = sum(full_payment_products) + sum(partial_payment_amounts × quantities)

// If ALL products are no-payment:
// Use gateway configuration (COD, full_payment, percentage, fixed_amount)

// Delivery charge allocation:
// - If hasFullPayment: Add to advance_payment
// - Otherwise: Add to due_amount

due_amount = grand_total - advance_payment
```

### Gateway Charge Options

| Option | Calculation |
|--------|-------------|
| `full_payment` | advance_payment = grand_total |
| `delivery_charge_only` | advance_payment = shipping_charge |
| `percentage` | advance_payment = (product_subtotal × percentage%) + shipping_charge |
| `fixed_amount` | advance_payment = fixed_amount + shipping_charge |

---

# 4. Inventory Management

## 4.1 Stock Storage

**Location**: `ProductVariant.stock` field (per-variant tracking).

## 4.2 Stock Operations

### Current Implementation
- **No reservation system**: Stock not reserved during checkout
- **No atomic deductions**: Stock handling not visible in order creation code
- **Manual management**: Stock updated via admin interface

### Stock Adjustment

**Files**:
- `src/features/admin/stock-adjustment/schema/stockAdjustmentModel.ts`
- `src/features/admin/stock-adjustment/schema/stockAdjustmentItemModel.ts`

**Note**: Full stock management implementation requires review of stock adjustment APIs.

## 4.3 Inventory Limitations

**Identified Issues**:
1. No race condition prevention for concurrent orders
2. No transaction-based stock reservation
3. No rollback on payment failure
4. Manual stock updates required

---

# 5. Order Creation Flow

## 5.1 Complete Flow Diagram

```mermaid
sequenceDiagram
    participant Customer
    participant API as /api/order
    participant Blacklist
    participant CustomerDB
    participant OrderLimiter
    participant FraudCheck
    participant PaymentGateway
    participant CouponDB
    participant OrderDB
    participant SMS
    participant IVR

    Customer->>API: POST /api/order
    API->>Blacklist: Check IP/Phone
    Blacklist-->>API: Block Status

    alt Blocked
        API-->>Customer: 403 Forbidden
    else Not Blocked
        API->>CustomerDB: Find/Update Customer
        CustomerDB-->>API: Customer Data

        alt Manually/Permanently Blocked
            API-->>Customer: 403 Forbidden
        else Whitelisted
            Note over API: Skip all checks
        else Check Limits
            API->>OrderLimiter: Check Order Frequency
            OrderLimiter-->>API: Limit Status

            alt Limit Exceeded
                API->>CustomerDB: Auto-block customer
                API-->>Customer: 403 Forbidden
            else Within Limits
                API->>FraudCheck: Check Courier Success Rate
                FraudCheck-->>API: Success Rate

                alt Below Minimum
                    API-->>Customer: 403 Forbidden
                else Passed
                    API->>PaymentGateway: Resolve Gateway
                    API->>CouponDB: Validate Coupon (if provided)
                    API->>OrderDB: Create Order
                    API->>OrderDB: Create OrderItems
                    API->>CouponDB: Increment Usage
                    API->>CustomerDB: Add Offers
                    API->>SMS: Send Order SMS
                    API->>IVR: Trigger IVR Call

                    alt Online Payment Required
                        API->>PaymentGateway: Initiate Payment
                        PaymentGateway-->>API: Payment URL
                        API-->>Customer: Payment URL + Offers
                    else COD
                        API-->>Customer: Order Created + Offers
                    end
                end
            end
        end
    end
```

## 5.2 Step-by-Step Implementation

### Step 1: Request Validation
```typescript
// Schema validation via Zod
orderValidationSchema = {
  phone: string (min 11 chars)
  email: string (valid email)
  address: string (min 5 chars)
  name: string (min 2 chars)
  items: array[{product_variant_id, quantity, unit_price}]
  payment_method: "cod" | "bkash" | "sslcommerz"
  payment_status: "unpaid" | "partial" | "paid" | "refunded"
  subtotal: number
  delivery_location: "inside_dhaka" | "outside_dhaka"
  + coupon fields
  + offer fields
}
```

### Step 2: Phone Normalization
```typescript
// Accepts: 017XXXXXXXX, +88017XXXXXXXX
// Normalizes to: +88017XXXXXXXX
// Validates: ^01[3-9]\d{8}$
```

### Step 3: Blacklist Check
**File**: `src/features/admin/ip-mobile-blocked/actions/checkBlackListed.ts`

Checks IP address and phone against blocked entries.

### Step 4: Customer Lookup/Upsert
```typescript
// Find by phone, update name/email, increment total_order
// Creates new customer if not exists
```

### Step 5: Block Status Evaluation

**File**: `src/app/api/order/route.ts` (lines 217-390)

**Check Types**:
1. **Manual Block**: `block_info.status === "manually_blocked"` → Reject
2. **Permanent Block**: `block_info.status === "permanent"` → Reject
3. **Whitelist**: `block_info.status === "whitelisted"` → Skip all checks
4. **Auto Block**: Check order frequency within time window

**Order Frequency Check**:
- **IP Address**: Count orders from same IP
- **Device ID**: Count orders from same device
- **Phone Number**: Count orders from same customer
- Uses `OrderLimiterSettingsModel` for thresholds

**Result**: If exceeded, auto-block for configured duration.

### Step 6: Success Rate Check (Fraud Detection)

**File**: `src/lib/fraud-check/systemFraudCheck.ts`

Queries configured courier APIs (Steadfast, RedX, Pathao, PaperFly) for:
- Total parcels
- Total delivered
- Total canceled
- Success rate = (delivered / total) × 100

**Blocking Logic**: If success_rate < minimum_required, block order.

### Step 7: Payment Gateway Resolution
```typescript
// Find active gateway by type (cod, bkash, sslcommerz)
// Validate gateway is available
```

### Step 8: Delivery Charge Resolution
```typescript
// Find delivery charge by location (inside_dhaka, outside_dhaka)
// Override to 0 if free_delivery flag set
```

### Step 9: Total Calculation
```typescript
computedSubtotal = sum(item.quantity × item.unit_price)
subtotal = provided subtotal (includes discounts)
shipping_charge = delivery.amount (or 0 if free_delivery)
grand_total = subtotal + shipping_charge
```

### Step 10: Payment Calculation
See [Payment Calculation Logic](#33-payment-calculation-logic-multi-product-cart).

### Step 11: Coupon Validation (if provided)
```typescript
// Check coupon exists
// Verify code matches
// Check status is "active"
// Verify not expired
// Verify usage count < maximum_use
// Check minimum_purchase requirement
```

### Step 12: Order Creation
```typescript
// Generate invoice ID using InvoiceSettingsModel prefix
// Create order with all computed fields
// Create order items
```

### Step 13: Offer Products Processing
```typescript
// For each item in cart:
//   Find variant
//   Find product
//   Check if product has offer_products
//   If valid offer:
//     Calculate expiry (now + validity hours)
//     Add to customer.offers array
//     Store in order.earned_offers for success page
```

### Step 14: Cleanup
```typescript
// Remove incomplete orders for purchased items
```

### Step 15: Notifications
```typescript
// Send order-created SMS
// Trigger IVR call
```

### Step 16: Payment Initiation (if required)
```typescript
// If sslcommerz: Call sslCommerzInit()
// If bkash: Call bKash create API
// Return payment URL to client
```

---

# 6. Order Lifecycle

## 6.1 Order Statuses

**File**: `src/features/admin/orders/schema/orderSchema.ts`

| Status | Description | Transitions |
|--------|-------------|-------------|
| `pending` | Initial state, awaiting confirmation | confirmed, processing, cancelled, hold |
| `not_responding` | Customer unreachable | confirmed, cancelled |
| `processing` | Being prepared | packed, confirmed, cancelled |
| `confirmed` | Order verified | processing, in_courier |
| `hold` | Temporary hold (follow-up required) | confirmed, cancelled |
| `in_courier` | Handed to delivery service | delivered, cancelled |
| `delivered` | Delivered to customer | completed |
| `completed` | Order finalized | - |
| `cancelled` | Order cancelled | - |
| `returned` | Product returned | completed |
| `partially_returned` | Some items returned | completed |
| `pending_return` | Return requested | returned, partially_returned |
| `damaged` | Damaged in transit | cancelled, returned |
| `hand_delivery` | Manual delivery | hand_delivery_completed |
| `hand_delivery_completed` | Manual delivery complete | completed |
| `in_complete` | Incomplete order data | pending, cancelled |
| `other` | Catch-all status | - |

## 6.2 Order Status Change API

**Endpoint**: `/api/admin/order-management/update-order-status` (PATCH)

**Business Logic**:
- Validates new status is valid transition
- Updates `order_status_added_at` timestamp
- Sets `last_updated_by` and `last_updated_at`
- Courier-specific updates for `in_courier` status

## 6.3 Courier Integration

**Supported Couriers**: Steadfast, RedX, Pathao, PaperFly, "others"

**Steadfast Fields**:
- `steadfast_consignment_id`
- `steadfast_invoice_id`
- `steadfast_tracking_code`
- `steadfast_status`
- `steadfast_sent_at`

**Courier APIs**:
- Bulk submission: `/api/admin/orders/steadfast/bulk`
- Status tracking: `/api/admin/orders/[id]/steadfast`

---

# 7. Cart System

## 7.1 Cart Schema

**File**: `src/features/client/cart/schema/cart.schema.ts`

```typescript
{
  customer_id?: ObjectId; // For logged-in users
  session_id?: string; // For guest users
  items: [{
    product_variant_id: ObjectId;
    product_id: ObjectId;
    quantity: number;
    selected_attributes?: [{
      attribute_id: ObjectId;
      attribute_item_id: ObjectId;
    }];
  }];
}
```

## 7.2 Cart Operations

### GET `/api/cart`
- Retrieves cart by `customer_id` (logged-in) or `session_id` (guest)
- Populates variants and products with categories/brands

### POST `/api/cart`
- Adds item or updates quantity if exists
- Validates product and variant exist
- Creates new cart if not exists

### PUT `/api/cart`
- Updates item quantity
- Removes item if quantity ≤ 0

### DELETE `/api/cart`
- Removes item from cart

## 7.3 Cart Merge Logic

**Not Implemented**: Currently separate carts for guest and logged-in users.

---

# 8. Payment Integration

## 8.1 Payment Methods

| Method | Gateway | Flow |
|--------|---------|------|
| COD | Cash on Delivery | No payment initiation, due_amount collected on delivery |
| bKash | Mobile Financial | Redirect to bKash, callback updates payment status |
| SSLCommerz | Payment Gateway | Redirect to SSLCommerz, IPN validates payment |

## 8.2 Payment Schema Fields

**In Order Document**:
```typescript
payment_method: ObjectId; // References PaymentMethod
payment_status: "unpaid" | "partial" | "paid" | "refunded";
transaction_id: string;
payment_gateway_data: {
  gateway: string;
  payment_id: string;
  redirect_url: string;
};
payment_details: {
  gateway: string;
  transaction_id: string;
  payment_id: string;
  amount: number;
  currency: string;
  payment_time: Date;
  raw_response: any;
};
```

## 8.3 Payment Gateway Schema

**File**: `src/features/admin/gateway/schema/paymentGatewayModel.ts`

```typescript
{
  type: "cod" | "bkash" | "sslcommerz";
  status: "active" | "inactive";
  charge_option: "full_payment" | "delivery_charge_only" | "percentage" | "fixed_amount";
  percentage_value?: number;
  fixed_amount?: number;
  store_id?: string; // SSLCommerz
  store_password?: string; // SSLCommerz
  username?: string; // bKash
  password?: string; // bKash
  app_key?: string; // bKash
  app_secret?: string; // bKash
}
```

## 8.4 Payment Flow

### SSLCommerz
1. `sslCommerzInit()` called with order details
2. Customer redirected to SSLCommerz
3. Payment completion via IPN (webhook)
4. Order updated via IPN handler

### bKash
1. Call `/api/payment/bkash/create`
2. Customer redirected to bKash
3. Callback validates and updates order

---

# 9. Discount & Coupon System

## 9.1 Coupon Schema

**File**: `src/features/admin/coupons/schema/coupon.schema.ts`

```typescript
{
  coupon_code: string; // Unique, uppercase
  description?: string;
  maximum_use: number; // Total usage limit
  discount_type: "percentage" | "amount";
  coupon_amount: number; // Discount value
  expiry_date: Date;
  used_count: number; // Current usage
  status: "active" | "inactive" | "expired";
  applicable_type: "all" | "products" | "categories";
  applicable_products: ObjectId[];
  applicable_categories: ObjectId[];
  excluded_categories: ObjectId[];
  excluded_brands: ObjectId[];
  minimum_purchase: number;
}
```

## 9.2 Coupon Validation Rules

1. **Code Match**: Provided code must match database record
2. **Status**: Must be "active"
3. **Expiry**: `expiry_date` must be in future
4. **Usage Limit**: `used_count < maximum_use`
5. **Minimum Purchase**: `subtotal >= minimum_purchase`

## 9.3 Coupon Application

**Location**: Order creation flow (lines 733-810)

```typescript
// Validation passes:
couponData = {
  coupon_id: coupon._id,
  coupon_code: coupon.coupon_code,
  coupon_discount_type: discount_type,
  coupon_discount_amount: calculated_amount,
  coupon_amount: final_discount,
}

// Stored in order:
coupon_id, coupon_code, coupon_discount_type,
coupon_discount_amount, coupon_amount

// Increment usage after order creation
CouponModel.findByIdAndUpdate(coupon_id, { $inc: { used_count: 1 } });
```

## 9.4 Offer Products (Customer-Specific)

**Different from coupons**: Tied to specific products, automatically granted on purchase.

**Flow**:
1. Customer purchases product with `offer_products`
2. Offer added to `customer.offers` array
3. Stored in `order.earned_offers` for display
4. Can be applied on future purchases

---

# 10. API Documentation

## 10.1 Product APIs

### Public
| Endpoint | Method | Auth | Request | Response |
|----------|--------|------|---------|----------|
| `/api/products` | GET | None | Query params | Paginated product list |
| `/api/products/[slug]` | GET | None | - | Product with variants |
| `/api/products/variants` | GET | None | - | All variants |
| `/api/products/variants/[id]` | GET | None | - | Single variant |

### Admin
| Endpoint | Method | Auth | Request | Response |
|----------|--------|------|---------|----------|
| `/api/admin/products` | GET | Admin | Query params | Admin product list |
| `/api/admin/products` | POST | Admin | Product body | Created product |
| `/api/admin/products/[id]` | GET | Admin | - | Single product |
| `/api/admin/products/[id]` | PUT | Admin | Product body | Updated product |
| `/api/admin/products/[id]` | DELETE | Admin | - | Deleted product |
| `/api/admin/products/[id]/variants` | GET | Admin | - | Product variants |
| `/api/admin/products/variants` | POST | Admin | Variant body | Created variant |
| `/api/admin/products/variants/[id]` | PUT | Admin | Variant body | Updated variant |

## 10.2 Cart APIs

| Endpoint | Method | Auth | Request | Response |
|----------|--------|------|---------|----------|
| `/api/cart` | GET | Session/Guest | session_id? | Cart with populated items |
| `/api/cart` | POST | Session/Guest | Cart item | Updated cart |
| `/api/cart` | PUT | Session/Guest | variant_id, qty | Updated cart |
| `/api/cart` | DELETE | Session/Guest | variant_id | Updated cart |

## 10.3 Order APIs

### Public
| Endpoint | Method | Auth | Request | Response |
|----------|--------|------|---------|----------|
| `/api/order` | POST | None | Order body | Order ID + Payment URL |

### Admin
| Endpoint | Method | Auth | Request | Response |
|----------|--------|------|---------|----------|
| `/api/admin/orders` | GET | Admin | Query params | Paginated orders |
| `/api/admin/orders/[id]` | GET | Admin | - | Single order with items |
| `/api/admin/orders/[id]` | PATCH | Admin | Update body | Updated order |
| `/api/admin/orders/[id]/items/[itemId]` | PATCH | Admin | Item body | Updated item |
| `/api/admin/order-management/update-order-status` | PATCH | Admin | status | Updated order |
| `/api/admin/orders/bulk-status-update` | PATCH | Admin | order_ids, status | Bulk updated |

## 10.4 Payment APIs

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/payment/sslcommerz/init` | POST | Initiate SSLCommerz payment |
| `/api/payment/sslcommerz/ipn` | POST | SSLCommerz webhook |
| `/api/payment/bkash/create` | POST | Initiate bKash payment |
| `/api/payment/bkash/callback` | POST | bKash payment callback |

---

# 11. Database Relationships

## 11.1 ER Diagram (Text)

```
Product (1) ─── (N) ProductVariant
Product (1) ─── (N) OrderItem (via variant)
Category (1) ─── (N) Product
Brand (1) ─── (N) Product
ProductVariant (1) ─── (N) VariantAttribute
Attribute (1) ─── (N) AttributeItem
VariantAttribute (N) ─── (1) Attribute
VariantAttribute (N) ─── (1) AttributeItem

Customer (1) ─── (N) Order
Customer (1) ─── (N) Cart
Order (1) ─── (N) OrderItem
OrderItem (N) ─── (1) ProductVariant
Order (N) ─── (1) Coupon
Order (N) ─── (1) PaymentMethod
Order (N) ─── (1) OrderSource
Order (N) ─── (1) OrderTag
Order (N) ─── (1) CustomerTag

Cart (N) ─── (1) Customer
Cart (N) ─── (1) ProductVariant
```

## 11.2 Key Relationships

### Product → Variant
- **Type**: 1:N
- **Foreign Key**: `ProductVariant.product_id`
- **Cascade**: None (manual)

### Customer → Order
- **Type**: 1:N
- **Foreign Key**: `Order.customer`
- **Cascade**: None

### Order → OrderItem
- **Type**: 1:N (via virtual)
- **Foreign Key**: `OrderItem.order_id`
- **Cascade**: Manual deletion

### Variant → Attribute
- **Type**: N:M (via VariantAttribute)
- **Junction**: `VariantAttribute`

---

# 12. Sequence Diagrams

## 12.1 Product Creation

```mermaid
sequenceDiagram
    participant Admin
    participant API
    participant ProductDB
    participant VariantDB

    Admin->>API: POST /api/admin/products
    API->>ProductDB: Create Product
    ProductDB-->>API: Product with _id
    API-->>Admin: Product created

    Admin->>API: POST /api/admin/products/variants
    API->>VariantDB: Create Base Variant
    VariantDB-->>API: Variant with _id
    API-->>Admin: Base variant created

    Admin->>API: POST /api/admin/products/variants
    API->>VariantDB: Create Additional Variants
    VariantDB-->>API: Variants created

    Admin->>API: POST /api/admin/products/variants/[id]/attributes
    API->>VariantDB: Link attributes
    API-->>Admin: Variant configured
```

## 12.2 Add to Cart

```mermaid
sequenceDiagram
    participant Customer
    participant CartAPI
    participant CartDB
    participant ProductDB
    participant VariantDB

    Customer->>CartAPI: POST /api/cart
    CartAPI->>VariantDB: Find variant
    VariantDB-->>CartAPI: Variant data
    CartAPI->>ProductDB: Find product
    ProductDB-->>CartAPI: Product data

    alt Logged in
        CartAPI->>CartDB: Find cart by customer_id
    else Guest
        CartAPI->>CartDB: Find cart by session_id
    end

    alt Cart exists
        CartAPI->>CartDB: Update item quantity
    else No cart
        CartAPI->>CartDB: Create cart with item
    end

    CartDB-->>CartAPI: Updated cart
    CartAPI-->>Customer: Cart with populated items
```

## 12.3 Checkout Flow

```mermaid
sequenceDiagram
    participant Customer
    participant Checkout
    participant CartDB
    participant OrderAPI
    participant OrderDB
    participant PaymentGateway

    Customer->>Checkout: Initiate checkout
    Checkout->>CartDB: Get cart
    CartDB-->>Checkout: Cart items

    Customer->>Checkout: Enter details
    Customer->>Checkout: Apply coupon (optional)
    Checkout->>OrderAPI: POST /api/order
    OrderAPI->>OrderDB: Create order
    OrderDB-->>OrderAPI: Order with _id

    alt Payment required
        OrderAPI->>PaymentGateway: Initiate payment
        PaymentGateway-->>OrderAPI: Payment URL
        OrderAPI-->>Checkout: Payment URL
        Checkout-->>Customer: Redirect to payment
    else COD
        OrderAPI-->>Checkout: Order created
        Checkout-->>Customer: Order confirmation
    end
```

## 12.4 Payment Success

```mermaid
sequenceDiagram
    participant Gateway
    participant IPN
    participant OrderDB
    participant SMS
    participant Customer

    Gateway->>IPN: Webhook (payment success)
    IPN->>OrderDB: Find order by transaction_id
    OrderDB-->>IPN: Order data
    IPN->>OrderDB: Update payment_status = "paid"
    IPN->>OrderDB: Update payment_details
    IPN->>SMS: Send payment confirmation SMS
    IPN-->>Gateway: 200 OK
    Gateway-->>Customer: Redirect to success page
```

## 12.5 Order Cancellation

```mermaid
sequenceDiagram
    participant Admin
    participant API
    participant OrderDB
    participant Inventory
    participant Customer

    Admin->>API: PATCH /api/admin/orders/[id] (status: cancelled)
    API->>OrderDB: Update order_status
    API->>OrderDB: Set cancelled_at timestamp
    API->>OrderDB: Set cancel_reason and cancel_note
    Note over API,Inventory: Stock restoration NOT implemented
    API->>Customer: Send cancellation SMS
    API-->>Admin: Order cancelled
```

---

# 13. Business Rules

## 13.1 Product Rules

1. **Title Length**: 2-200 characters
2. **Slug Format**: Lowercase alphanumeric with hyphens only
3. **Special Price**: Must be less than regular price
4. **Partial Payment**: Required when `payment_option === "partial-payment"`
5. **Active Products Only**: Only `status === "active"` products visible to customers

## 13.2 Variant Rules

1. **SKU**: Required, unique, uppercase
2. **Stock**: Cannot be negative
3. **Barcode**: Unique (sparse - allows null)
4. **Variant Type**: Must be "base" or "variant"

## 13.3 Coupon Rules

1. **Code Matching**: Case-insensitive comparison
2. **Expiry**: Must be in future
3. **Usage Limit**: `used_count < maximum_use`
4. **Minimum Purchase**: `subtotal >= minimum_purchase`
5. **Applicability**: Respects `applicable_type`, `applicable_products`, `applicable_categories`, `excluded_categories`, `excluded_brands`

## 13.4 Order Creation Rules

1. **Phone Format**: Must match Bangladeshi format `^01[3-9]\d{8}$`
2. **Blacklist**: Blocked IP/phone rejected immediately
3. **Whitelist**: Skips all fraud checks
4. **Order Frequency**: Limited by IP/device/phone within time window
5. **Success Rate**: Blocked if courier success rate below minimum
6. **Payment Gateway**: Must be active
7. **Delivery Charge**: Must exist for selected location

## 13.5 Inventory Rules

1. **Stock Validation**: No enforcement at order creation (identified issue)
2. **Negative Stock**: Possible (identified issue)
3. **Race Conditions**: No prevention (identified issue)

## 13.6 Payment Rules

1. **Full Payment Products**: Added to advance_payment, includes delivery charge
2. **Partial Payment Products**: `partial_payment_amount × quantity` added to advance_payment
3. **No Payment Products**: Added to due_amount only
4. **Gateway Override**: Product payment options override gateway config

## 13.7 Offer Rules

1. **Offer Validity**: All required fields must be present (title, type, products)
2. **Free Delivery**: `value` optional for `offer_type === "free_delivery"`
3. **Offer Expiry**: `expires_at = created_at + validity_hours`
4. **Offer Granting**: Automatic on purchase of source product

---

# 14. Architecture Review

## 14.1 Strengths

1. **Flexible Payment Options**: Product-level payment configuration enables complex business models
2. **Comprehensive Fraud Detection**: Multi-layer blocking (IP, device, phone, courier history)
3. **Offer System**: Innovative product-based offer grants
4. **Courier Integration**: Support for multiple delivery services
5. **Order Status Tracking**: Detailed status workflow with timestamps
6. **SMS/IVR Integration**: Automated customer notifications

## 14.2 Weaknesses

### High Impact

1. **No Stock Reservation**: Race conditions allow overselling
   - **Risk**: Customers can order out-of-stock items
   - **Recommendation**: Implement atomic stock reservation with transactions

2. **No Payment Transaction Rollback**: Failed payments don't restore resources
   - **Risk**: Resources consumed without payment
   - **Recommendation**: Implement compensation transactions

3. **No Cart Merge**: Guest → Auth cart data loss
   - **Risk**: Customer frustration, abandoned carts
   - **Recommendation**: Implement cart merge on login

### Medium Impact

4. **Limited Coupon Validation**: No product/category/brand checking at application
   - **Risk**: Coupons apply to excluded items
   - **Recommendation**: Implement full coupon validation logic

5. **No Soft Delete**: Products permanently deleted
   - **Risk**: Data loss, unrecoverable errors
   - **Recommendation**: Add deleted_at timestamp

6. **Manual Stock Management**: No automated stock deduction
   - **Risk**: Inventory discrepancies
   - **Recommendation**: Automate stock operations

### Low Impact

7. **Missing Indexes**: Some query patterns lack compound indexes
   - **Risk**: Slow queries at scale
   - **Recommendation**: Review slow queries and add indexes

8. **Large Order Payload**: Single API handles entire order creation
   - **Risk**: Difficult to test and maintain
   - **Recommendation**: Consider decomposing into services

## 14.3 Technical Debt

1. **Block Status Logic**: Duplicated in schema method and API function
2. **Offer Processing**: Complex nested loops in order creation
3. **Hard-coded Courier List**: Enum should be database-driven
4. **Missing Error Types**: Generic error handling

## 14.4 Security Concerns

1. **No Rate Limiting**: Order creation endpoint unprotected
2. **No Request Signing**: Webhook verification vulnerable
3. **Plaintext Passwords**: Payment gateway credentials stored as-is

## 14.5 Performance Bottlenecks

1. **N+1 Queries**: Order item population inefficient
2. **No Caching**: Product/category/brand data uncached
3. **Full SMS on Every Order**: Not queued for async processing

## 14.6 Recommendations Priority

| Priority | Issue | Effort | Impact |
|----------|-------|--------|--------|
| HIGH | Stock reservation system | High | Critical |
| HIGH | Payment rollback mechanism | Medium | Critical |
| HIGH | Coupon full validation | Low | High |
| MEDIUM | Cart merge logic | Medium | High |
| MEDIUM | Rate limiting | Low | Medium |
| MEDIUM | Soft delete implementation | Low | Medium |
| LOW | Caching layer | High | Medium |
| LOW | Index optimization | Low | Low |

---

# Appendix A: File Reference

## Core Schemas
- Product: `src/features/admin/products/schema/product.schema.ts`
- ProductVariant: `src/features/admin/products/schema/productVariant.schema.ts`
- VariantAttribute: `src/features/admin/products/schema/variantAttribute.schema.ts`
- Order: `src/features/admin/orders/schema/orderSchema.ts`
- OrderItem: Embedded in Order schema
- Cart: `src/features/client/cart/schema/cart.schema.ts`
- Customer: `src/features/admin/customer/schema/customerSchema.ts`
- Coupon: `src/features/admin/coupons/schema/coupon.schema.ts`
- Category: `src/features/admin/categories/schema/categorySchema.ts`
- Brand: `src/features/admin/brands/schema/brand.schema.ts`

## Core APIs
- Order Creation: `src/app/api/order/route.ts`
- Cart Management: `src/app/api/cart/route.ts`
- Product APIs: `src/app/api/admin/products/route.ts`
- Variant APIs: `src/app/api/admin/products/variants/route.ts`

## Utilities
- Fraud Check: `src/lib/fraud-check/systemFraudCheck.ts`
- Blacklist Check: `src/features/admin/ip-mobile-blocked/actions/checkBlackListed.ts`
- SMS Service: `src/features/admin/sms/utils/smsService.ts`
- IVR Trigger: `src/features/admin/ivr/lib/ivrTrigger.ts`

---

*Documentation generated on 2026-08-03*
*For questions or updates, consult the source files referenced above.*
