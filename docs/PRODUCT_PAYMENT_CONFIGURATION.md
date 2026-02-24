# Product Payment Configuration - Implementation Guide

**Date**: January 31, 2026  
**Version**: 2.0

---

## Overview

The payment system now prioritizes **product-level payment configuration** over payment gateway settings. This allows specific products to require full or partial payment upfront, while other products can use flexible payment gateway options.

---

## Payment Configuration Priority

```
┌─────────────────────────────────────────┐
│  Product Payment Configuration          │
│  (Highest Priority)                     │
│  - full-payment                         │
│  - partial-payment                      │
│  - no-payment (uses gateway config)     │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│  Payment Gateway Configuration          │
│  (Fallback when product = no-payment)   │
│  - COD (Cash on Delivery)               │
│  - bKash                                │
│  - SSLCommerz                           │
│  - Custom gateway options               │
└─────────────────────────────────────────┘
```

---

## Product Payment Options

### 1. **Full Payment** (`full-payment`)

**Behavior:**

- Customer MUST pay the entire order amount upfront
- COD payment option is **hidden** from customers
- Only online payment gateways (bKash, SSLCommerz) are available
- Overrides all payment gateway configurations

**Use Cases:**

- High-value products
- Limited stock items
- Products requiring immediate payment confirmation
- Special order items

**Example:**

```typescript
// Product Configuration
{
  payment_option: "full-payment",
  regular_price: 5000
}

// Result
advance_payment = grand_total (5000 + delivery_charge)
due_on_delivery = 0
available_gateways = ["bkash", "sslcommerz"] // COD hidden
```

---

### 2. **Partial Payment** (`partial-payment`)

**Behavior:**

- Customer pays a configured partial amount upfront
- COD payment option is **hidden** from customers
- Only online payment gateways available
- Remaining amount paid on delivery
- Product must have `partial_payment_amount` configured

**Use Cases:**

- Pre-orders
- Custom products
- Booking/reservation products
- High-ticket items with installment options

**Example:**

```typescript
// Product Configuration
{
  payment_option: "partial-payment",
  partial_payment_amount: 1000,
  regular_price: 5000
}

// Result
advance_payment = 1000
due_on_delivery = (5000 + delivery_charge) - 1000
available_gateways = ["bkash", "sslcommerz"] // COD hidden
```

---

### 3. **No Payment** (`no-payment`)

**Behavior:**

- Uses standard payment gateway configuration
- All payment options available (including COD)
- Gateway settings determine payment flow
- Default behavior for most products

**Use Cases:**

- Regular products
- Standard e-commerce items
- Products with flexible payment options

**Example:**

```typescript
// Product Configuration
{
  payment_option: "no-payment",
  regular_price: 500
}

// Gateway Configuration (example: COD)
{
  type: "cod",
  charge_option: "full_payment"
}

// Result
advance_payment = 0 (for COD)
due_on_delivery = 500 + delivery_charge
available_gateways = ["cod", "bkash", "sslcommerz"] // All available
```

---

## Implementation Details

### Backend Changes

#### 1. Order API (`/api/order`)

**File:** `src/app/api/order/route.ts`

**Logic Flow:**

```typescript
// 1. Fetch product payment configuration
const product = await ProductModel.findOne({ _id: variant.product_id });
const productPaymentOption = product.payment_option;
const partialPaymentAmount = product.partial_payment_amount;

// 2. Calculate advance payment based on product configuration
if (productPaymentOption === "full-payment") {
  advance_payment = grand_total;
} else if (productPaymentOption === "partial-payment") {
  advance_payment = Math.min(grand_total, partialPaymentAmount);
} else {
  // Use gateway configuration
  advance_payment = calculateFromGateway(gateway);
}
```

#### 2. Gateway API (`/api/gateway`)

**File:** `src/app/api/gateway/route.ts`

**Logic Flow:**

```typescript
// Accept product_id as query parameter
const productId = searchParams.get("product_id");

// Check product payment configuration
const product = await ProductModel.findById(productId);

// Filter out COD if product requires payment
if (
  product.payment_option === "full-payment" ||
  product.payment_option === "partial-payment"
) {
  query.type = { $ne: "cod" }; // Exclude COD
}
```

### Frontend Changes

#### 1. OrderForm Component

**File:** `src/features/client/product/components/OrderForm.tsx`

**Changes:**

- Pass `product_id` to gateway API
- Gateway list automatically filtered based on product configuration
- Payment options dynamically updated

```typescript
// Fetch gateways with product context
const url = currentProductId
  ? `/api/gateway?product_id=${currentProductId}`
  : "/api/gateway";
```

#### 2. ProductDetails Component

**File:** `src/features/client/product/components/ProductDetails.tsx`

**Changes:**

- Pass `currentProductId` to OrderForm component
- Already implemented in existing code

---

## Database Schema

### Product Schema

```typescript
interface IProduct {
  payment_option: "partial-payment" | "full-payment" | "no-payment";
  partial_payment_amount?: number; // Required when payment_option = "partial-payment"
  // ... other fields
}
```

**Validation:**

- If `payment_option === "partial-payment"`, `partial_payment_amount` must be > 0
- If `payment_option === "full-payment"`, `partial_payment_amount` is ignored
- If `payment_option === "no-payment"`, `partial_payment_amount` is ignored

---

## Admin Configuration Guide

### Setting Up Product Payment

1. **Navigate to Product Edit/Create Form**
   - Go to Admin > Product Management > Products

2. **Select Payment Option**
   - **No Payment**: Use default gateway settings (recommended for most products)
   - **Full Payment**: Require full payment upfront (COD will be hidden)
   - **Partial Payment**: Require partial payment upfront (COD will be hidden)

3. **Configure Partial Payment Amount** (if selected)
   - Enter the amount customer must pay upfront
   - Must be less than or equal to product price
   - Example: For ৳5000 product, set ৳1000 as partial payment

4. **Save Product**
   - Changes take effect immediately
   - Frontend will automatically hide/show payment options

---

## Testing Scenarios

### Test Case 1: Full Payment Product

**Setup:**

```typescript
Product: {
  title: "Premium Laptop",
  regular_price: 50000,
  payment_option: "full-payment"
}
```

**Expected Results:**

- ✅ Only bKash and SSLCommerz visible
- ✅ COD option hidden
- ✅ Customer must pay ৳50,000 + delivery upfront
- ✅ Due on delivery = ৳0

### Test Case 2: Partial Payment Product

**Setup:**

```typescript
Product: {
  title: "Custom Phone",
  regular_price: 30000,
  payment_option: "partial-payment",
  partial_payment_amount: 5000
}
```

**Expected Results:**

- ✅ Only bKash and SSLCommerz visible
- ✅ COD option hidden
- ✅ Customer pays ৳5,000 upfront
- ✅ Due on delivery = ৳25,000 + delivery

### Test Case 3: No Payment Product

**Setup:**

```typescript
Product: {
  title: "Regular T-Shirt",
  regular_price: 500,
  payment_option: "no-payment"
}

Gateway (COD): {
  type: "cod",
  charge_option: "full_payment"
}
```

**Expected Results:**

- ✅ All payment options visible (COD, bKash, SSLCommerz)
- ✅ If COD selected: Pay ৳0 upfront
- ✅ Due on delivery = ৳500 + delivery

---

## Migration Notes

### Existing Products

- All existing products default to `payment_option: "no-payment"`
- No breaking changes to existing order flow
- COD remains available for existing products

### New Products

- Must explicitly set payment_option during creation
- Defaults to `"no-payment"` if not specified
- Validation ensures partial_payment_amount is set when needed

---

## API Examples

### Create Product with Full Payment

```typescript
POST /api/admin/products

{
  "title": "Premium Watch",
  "regular_price": 15000,
  "payment_option": "full-payment",
  // ... other fields
}
```

### Create Product with Partial Payment

```typescript
POST /api/admin/products

{
  "title": "Smartphone",
  "regular_price": 25000,
  "payment_option": "partial-payment",
  "partial_payment_amount": 5000,
  // ... other fields
}
```

### Fetch Available Gateways for Product

```typescript
GET /api/gateway?product_id=60f7b1234567890abcdef123

// Response (full-payment product)
{
  "success": true,
  "data": [
    {
      "type": "bkash",
      "title": "bKash",
      // ... gateway details
    },
    {
      "type": "sslcommerz",
      "title": "SSLCommerz",
      // ... gateway details
    }
    // Note: COD is excluded
  ]
}
```

---

## Constants Reference

**File:** `src/features/admin/products/constant/productConstant.ts`

```typescript
export const productPaymentType = {
  PARTIAL_PAYMENT: "partial-payment",
  FULL_PAYMENT: "full-payment",
  NO_PAYMENT: "no-payment",
} as const;
```

---

## Troubleshooting

### Issue: COD Still Visible for Full Payment Product

**Solution:**

1. Check product `payment_option` is set to "full-payment"
2. Clear browser cache
3. Verify gateway API is receiving correct product_id
4. Check network tab for `/api/gateway?product_id=xxx` request

### Issue: Partial Payment Not Working

**Solution:**

1. Ensure `partial_payment_amount` is set and > 0
2. Verify `payment_option === "partial-payment"`
3. Check backend logs for calculation errors
4. Confirm gateway configuration is active

### Issue: Payment Gateway Not Loading

**Solution:**

1. Check `/api/gateway` endpoint is accessible
2. Verify at least one gateway is active in admin
3. Check product_id is valid MongoDB ObjectId
4. Review server logs for errors

---

## Future Enhancements

- [ ] Support multiple payment installments
- [ ] Product-specific payment gateway restrictions
- [ ] Time-based payment configuration (e.g., full payment required after X hours)
- [ ] Customer-tier based payment options
- [ ] Payment plan templates for product categories

---

## Related Documentation

- [ORDER_SUMMARY_CALCULATION_REPORT.md](./ORDER_SUMMARY_CALCULATION_REPORT.md) - Overall order calculation logic
- Product Schema Documentation
- Payment Gateway Configuration Guide

---

**Last Updated:** January 31, 2026  
**Maintained By:** Development Team
