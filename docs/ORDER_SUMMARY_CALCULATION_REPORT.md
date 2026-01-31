# Order Summary Calculation - Comprehensive Report

**Generated**: January 24, 2026  
**Version**: 1.0

---

## Table of Contents

1. [Overview](#overview)
2. [Frontend Calculation Flow](#frontend-calculation-flow)
3. [Backend Validation & Processing](#backend-validation--processing)
4. [Database Schema](#database-schema)
5. [Calculation Formulas](#calculation-formulas)
6. [Payment Gateway Logic](#payment-gateway-logic)
7. [Coupon Discount System](#coupon-discount-system)
8. [Complete Example](#complete-example)

---

## Overview

The order summary calculation is a multi-layer process that involves:

- **Frontend**: Real-time calculation and display
- **Backend API**: Validation and final computation
- **Database**: Persisting the calculated values

---

## Frontend Calculation Flow

### 1. **ProductDetails Component** (`ProductDetails.tsx`)

#### Base Price Calculation

```typescript
// Current price depends on campaign or variant
const currentPrice = useMemo(() => {
  if (activeCampaign && selectedCampaignProduct) {
    return (
      selectedCampaignProduct.variant_price.special ||
      selectedCampaignProduct.variant_price.regular
    );
  }
  return selectedVariant
    ? selectedVariant.special_price || selectedVariant.regular_price
    : product.regular_price;
}, [selectedVariant, product, activeCampaign, selectedCampaignProduct]);
```

**Conditions Considered:**

- ✅ Active campaign pricing (if product is in campaign)
- ✅ Variant special price (discount price)
- ✅ Variant regular price
- ✅ Product base regular price (fallback)

#### Total Price Calculation

```typescript
const totalPrice = currentPrice * quantity;
```

**Simple Formula:**

```
Total Price = Current Price × Quantity
```

---

### 2. **OrderForm Component** (`OrderForm.tsx`)

#### Delivery Charge Calculation

```typescript
const selectedDeliveryAmount = useMemo(() => {
  const match = deliveryOptions.find(
    (d) => d.location === orderForm.courierOption,
  );
  return match ? match.amount : 0;
}, [deliveryOptions, orderForm.courierOption]);
```

**Conditions:**

- Fetched from API (`/api/delivery-charge`)
- Stored in `DeliveryChargeModel`
- User selects location:
  - `inside_dhaka` → typically ৳60
  - `outside_dhaka` → typically ৳120

#### Subtotal with Coupon Discount

```typescript
const totalWithDelivery = useMemo(() => {
  const basePrice = discountedSubtotal || totalPrice;
  return basePrice + selectedDeliveryAmount;
}, [totalPrice, selectedDeliveryAmount, discountedSubtotal]);
```

**Formula:**

```
Subtotal = Total Price (before delivery)
Discounted Subtotal = Subtotal - Coupon Discount Amount
Total with Delivery = Discounted Subtotal + Delivery Charge
```

#### Payment Gateway Calculation

```typescript
const payableNow = useMemo(() => {
  if (!selectedGateway) return 0;
  const full = calculatedFinalTotal;

  if (selectedGateway.type === "cod") return 0;

  const opt = selectedGateway.charge_option;

  if (!opt || opt === "full_payment") return full;

  if (opt === "delivery_charge_only") return selectedDeliveryAmount;

  if (opt === "percentage") {
    const p = Math.max(0, Math.min(100, selectedGateway.percentage_value || 0));
    return Math.round((full * p) / 100);
  }

  if (opt === "fixed_amount") {
    return Math.min(full, Math.max(0, selectedGateway.fixed_amount || 0));
  }

  return full;
}, [selectedGateway, calculatedFinalTotal, selectedDeliveryAmount]);
```

**Gateway Options:**

1. **COD (Cash on Delivery)**: Pay nothing now
2. **Full Payment**: Pay entire amount
3. **Delivery Charge Only**: Pay only delivery fee
4. **Percentage**: Pay X% of total
5. **Fixed Amount**: Pay specific fixed amount

#### Due on Delivery

```typescript
const dueOnDelivery = useMemo(() => {
  if (!selectedGateway) return 0;
  const full = calculatedFinalTotal;
  if (selectedGateway.type === "cod") return full;
  const due = full - payableNow;
  return due < 0 ? 0 : due;
}, [calculatedFinalTotal, payableNow, selectedGateway]);
```

**Formula:**

```
Due on Delivery = Total Amount - Payable Now
```

---

## Backend Validation & Processing

### API Endpoint: `/api/order` (`route.ts`)

#### Step 1: Fetch Gateway & Delivery Settings

```typescript
// Resolve payment gateway by type
const gateway = await PaymentGatewayModel.findOne({
  type: payload.payment_method,
  status: "active",
}).lean();

// Resolve delivery charge by selected location
const delivery = await DeliveryChargeModel.findOne({
  location: payload.delivery_location,
  status: "active",
}).lean();
```

#### Step 2: Calculate Subtotal from Items

```typescript
const shipping_charge = Number(delivery.amount || 0);
const computedSubtotal = payload.items.reduce((total, item) => {
  return total + item.quantity * item.unit_price;
}, 0);
const subtotal = Math.max(computedSubtotal, Number(payload.subtotal || 0));
```

**Backend ensures:**

- Uses computed value from items
- Compares with frontend-provided subtotal
- Uses the maximum to prevent manipulation

#### Step 3: Calculate Grand Total

```typescript
const grand_total = Math.max(0, subtotal + shipping_charge);
```

#### Step 4: Calculate Advance Payment

```typescript
let advance_payment = 0;
if (gateway.type === "cod") {
  advance_payment = 0;
} else {
  const opt = gateway.charge_option;

  if (!opt || opt === "full_payment") {
    advance_payment = grand_total;
  } else if (opt === "delivery_charge_only") {
    advance_payment = shipping_charge;
  } else if (opt === "percentage") {
    const p = Math.max(0, Math.min(100, Number(gateway.percentage_value || 0)));
    advance_payment = Math.round((grand_total * p) / 100);
  } else if (opt === "fixed_amount") {
    advance_payment = Math.max(
      0,
      Math.min(grand_total, Number(gateway.fixed_amount || 0)),
    );
  }
}
```

#### Step 5: Handle Coupon Discount

```typescript
// Validate coupon
const coupon = await CouponModel.findById(payload.coupon_id);

// Verify coupon is valid
if (coupon.status !== "active") {
  throw new Error("Coupon is no longer active");
}

if (coupon.expiry_date < new Date()) {
  throw new Error("Coupon has expired");
}

if (coupon.used_count >= coupon.maximum_use) {
  throw new Error("Coupon usage limit exceeded");
}

couponData = {
  coupon_id: coupon._id,
  coupon_code: coupon.coupon_code,
  coupon_discount_type: payload.coupon_discount_type,
  coupon_discount_amount: payload.coupon_discount_amount || 0,
  coupon_amount: payload.coupon_amount || 0,
};
```

#### Step 6: Calculate Final Due Amount

```typescript
const discount_amount = 0; // No regular discount currently
const coupon_discount_amount = couponData?.coupon_discount_amount || 0;
const due_amount = Math.max(
  0,
  grand_total - discount_amount - coupon_discount_amount,
);
```

---

## Database Schema

### Order Schema (`OrderModel`)

```typescript
{
  // Customer & Delivery
  customer: ObjectId,
  shipping_address: String,
  district: String,
  thana: String,
  delivery_location: "inside_dhaka" | "outside_dhaka",

  // Financial Fields
  shipping_charge: Number,           // Delivery fee
  subtotal: Number,                  // Items total before shipping
  discount_type: String,             // "none" | "percentage" | "amount"
  discount_amount: Number,           // Regular discount amount
  grand_total: Number,               // Final total amount
  advance_payment: Number,           // Amount paid upfront
  due_amount: Number,                // Amount due on delivery
  paid_amount: Number,               // Total amount paid (tracks partial payments)

  // Coupon Fields
  coupon_id: ObjectId,
  coupon_code: String,
  coupon_discount_type: "percentage" | "amount",
  coupon_discount_amount: Number,    // Actual discount applied
  coupon_amount: Number,             // Coupon value/amount

  // Payment
  payment_method: ObjectId,          // Reference to PaymentGatewayModel
  payment_status: "unpaid" | "partial" | "paid" | "refunded",
  transaction_id: String,

  // Status
  order_status: String,
  payment_gateway_data: Object,
  payment_details: Object,

  // Timestamps
  createdAt: Date,
  updatedAt: Date
}
```

### Order Item Schema (`OrderItemModel`)

```typescript
{
  order_id: ObjectId,
  product_variant_id: ObjectId,
  quantity: Number,
  unit_price: Number,
  subtotal: Number,                  // quantity * unit_price
  discount_type: String,
  discount_amount: Number,
  grand_total: Number,
  return_quantity: Number,
  return_status: String
}
```

### Payment Gateway Schema (`PaymentGatewayModel`)

```typescript
{
  type: "cod" | "bkash" | "sslcommerz",
  status: "active" | "inactive",
  charge_option: "full_payment" | "delivery_charge_only" | "percentage" | "fixed_amount",
  percentage_value: Number,          // Used if charge_option is "percentage"
  fixed_amount: Number,              // Used if charge_option is "fixed_amount"
}
```

### Delivery Charge Schema (`DeliveryChargeModel`)

```typescript
{
  location: "inside_dhaka" | "outside_dhaka",
  amount: Number,                    // Delivery fee
  status: "active" | "inactive"
}
```

### Coupon Schema (`CouponModel`)

```typescript
{
  coupon_code: String,
  discount_type: "percentage" | "amount",
  discount_value: Number,            // Percentage or fixed amount
  minimum_order_value: Number,
  maximum_discount_amount: Number,
  expiry_date: Date,
  status: "active" | "inactive",
  used_count: Number,
  maximum_use: Number
}
```

---

## Calculation Formulas

### Summary of All Formulas

```
1. Item Subtotal = Unit Price × Quantity

2. Order Subtotal = Sum of all Item Subtotals

3. Coupon Discount Amount =
   - If discount_type === "percentage":
     Subtotal × (discount_value / 100)
     (capped at maximum_discount_amount)
   - If discount_type === "amount":
     discount_value

4. Discounted Subtotal = Subtotal - Coupon Discount Amount

5. Grand Total = Discounted Subtotal + Shipping Charge

6. Advance Payment (Payable Now) =
   - If COD: 0
   - If Full Payment: Grand Total
   - If Delivery Charge Only: Shipping Charge
   - If Percentage: Grand Total × (percentage_value / 100)
   - If Fixed Amount: Min(Grand Total, fixed_amount)

7. Due Amount = Grand Total - Advance Payment

8. Due on Delivery =
   - If COD: Grand Total
   - Otherwise: Due Amount
```

---

## Payment Gateway Logic

### Supported Payment Methods

1. **COD (Cash on Delivery)**
   - Customer pays nothing online
   - Full amount collected on delivery
   - `advance_payment = 0`
   - `due_amount = grand_total`

2. **bKash**
   - Online payment gateway
   - Redirect to bKash portal
   - Amount depends on gateway settings

3. **SSLCommerz**
   - Online payment gateway
   - Redirect to SSLCommerz portal
   - Amount depends on gateway settings

### Gateway Charge Options

**1. Full Payment**

```typescript
advance_payment = grand_total;
due_amount = 0;
```

**2. Delivery Charge Only**

```typescript
advance_payment = shipping_charge;
due_amount = grand_total - shipping_charge;
```

**3. Percentage Payment**

```typescript
advance_payment = grand_total × (percentage_value / 100)
due_amount = grand_total - advance_payment

// Example: 30% payment on ৳1000
advance_payment = 1000 × 0.30 = ৳300
due_amount = ৳700
```

**4. Fixed Amount**

```typescript
advance_payment = min(grand_total, fixed_amount)
due_amount = grand_total - advance_payment

// Example: Fixed ৳200 on ৳1000 order
advance_payment = min(1000, 200) = ৳200
due_amount = ৳800
```

---

## Coupon Discount System

### Validation Steps (Frontend)

```typescript
// API: /api/coupons/validate
POST {
  coupon_code: "SAVE20",
  order_total: 1000
}

Response: {
  valid: true,
  coupon: {
    _id: "...",
    coupon_code: "SAVE20",
    discount_type: "percentage",
    discount_value: 20,
    discount_amount: 200,  // Calculated discount
    minimum_order_value: 500,
    maximum_discount_amount: 500
  }
}
```

### Discount Calculation

**Percentage Discount:**

```typescript
if (discount_type === "percentage") {
  calculated_discount = (order_total × discount_value) / 100;

  // Apply maximum cap
  final_discount = Math.min(calculated_discount, maximum_discount_amount);
}

// Example: 20% off on ৳1000 with ৳500 max
calculated_discount = 1000 × 0.20 = ৳200
final_discount = min(200, 500) = ৳200
```

**Fixed Amount Discount:**

```typescript
if (discount_type === "amount") {
  final_discount = discount_value;
}

// Example: ৳100 off
final_discount = ৳100
```

### Validation Rules

1. ✅ Coupon must be active
2. ✅ Must not be expired
3. ✅ Order total must meet minimum requirement
4. ✅ Usage count must be below maximum
5. ✅ Discount is capped at maximum_discount_amount

---

## Complete Example

### Scenario

- **Product**: Premium Headphones
- **Unit Price**: ৳2,500
- **Quantity**: 2
- **Location**: Outside Dhaka
- **Coupon**: SAVE20 (20% off, max ৳500)
- **Payment Method**: bKash (30% advance)

### Step-by-Step Calculation

#### 1. Item Subtotal

```
Item Subtotal = ৳2,500 × 2 = ৳5,000
```

#### 2. Order Subtotal

```
Order Subtotal = ৳5,000
```

#### 3. Coupon Discount

```
Discount = 5,000 × 20% = ৳1,000
Capped at max = min(1,000, 500) = ৳500
```

#### 4. Discounted Subtotal

```
Discounted Subtotal = ৳5,000 - ৳500 = ৳4,500
```

#### 5. Delivery Charge

```
Outside Dhaka = ৳120
```

#### 6. Grand Total

```
Grand Total = ৳4,500 + ৳120 = ৳4,620
```

#### 7. Advance Payment (30%)

```
Advance Payment = ৳4,620 × 30% = ৳1,386
```

#### 8. Due on Delivery

```
Due on Delivery = ৳4,620 - ৳1,386 = ৳3,234
```

### Final Summary Display

```
┌─────────────────────────────────────┐
│       ORDER SUMMARY                 │
├─────────────────────────────────────┤
│ Product: Premium Headphones         │
│ Unit Price: ৳2,500                  │
│ Quantity: 2                          │
│ Subtotal: ৳5,000                    │
│                                      │
│ Coupon (SAVE20): -৳500              │
│ Discounted Subtotal: ৳4,500         │
│                                      │
│ Delivery (Outside Dhaka): ৳120      │
│                                      │
│ Total: ৳4,620                       │
│                                      │
│ Pay Now (30%): ৳1,386               │
│ Due on Delivery: ৳3,234             │
└─────────────────────────────────────┘
```

---

## Key Conditions & Business Rules

### Frontend Conditions

1. ✅ Campaign pricing takes precedence over regular pricing
2. ✅ Variant special price overrides regular price
3. ✅ Delivery charge based on user's selected location
4. ✅ Coupon validation happens before order placement
5. ✅ Payment gateway options fetched dynamically from API
6. ✅ Real-time calculation as user changes quantity

### Backend Conditions

1. ✅ Phone number must be valid Bangladeshi number (01XXXXXXXXX)
2. ✅ Address must be at least 5 characters
3. ✅ District and Thana are required
4. ✅ Payment gateway must be active
5. ✅ Delivery option must be active
6. ✅ Computed subtotal validated against frontend value
7. ✅ Coupon validated for:
   - Active status
   - Not expired
   - Usage limit not exceeded
   - Minimum order value met
8. ✅ Customer blacklist checked (IP, phone, device)
9. ✅ Order limiter applied (prevents fraud)
10. ✅ Success rate blocking (if enabled)

### Database Integrity

1. ✅ All monetary values stored as Numbers
2. ✅ References use ObjectId for relationships
3. ✅ Timestamps automatically managed
4. ✅ Virtual fields for related data
5. ✅ Indexes for performance optimization
6. ✅ Validation at schema level

---

## Files Involved

### Frontend

- `src/features/client/product/components/ProductDetails.tsx`
- `src/features/client/product/components/OrderForm.tsx`
- `src/features/client/product/lib/mock-data.ts`

### Backend

- `src/app/api/order/route.ts`
- `src/app/api/coupons/validate/route.ts`
- `src/app/api/delivery-charge/route.ts`
- `src/app/api/gateway/route.ts`

### Database Models

- `src/features/admin/orders/schema/orderSchema.ts`
- `src/features/admin/gateway/schema/paymentGatewayModel.ts`
- `src/features/admin/deliveryPartners/schema/deliveryChargeSchema.ts`
- `src/features/admin/coupons/schema/coupon.schema.ts`
- `src/features/admin/customer/schema/customerSchema.ts`

### Types

- `src/features/admin/products/types/products.types.ts`
- `src/features/admin/orders/types/orderType.ts`

---

## Product Payment Options (New Feature)

### Schema Addition

```typescript
// Product Schema
{
  payment_option: "partial-payment" | "full-payment" | "no-payment",
  partial_payment_amount: Number  // Required when payment_option is "partial-payment"
}
```

### Payment Option Logic

**1. No Payment**

- Product is free or payment is handled in-store
- No advance payment required
- `advance_payment = 0`

**2. Full Payment**

- Customer must pay complete amount
- Overrides gateway settings
- `advance_payment = grand_total`

**3. Partial Payment**

- Customer pays fixed amount specified in product
- `advance_payment = product.partial_payment_amount`
- Remaining amount collected on delivery

### Implementation Considerations

**Frontend:**

- Display payment option on product details
- Show partial payment amount if applicable
- Update order summary based on product's payment_option

**Backend:**

- Validate partial_payment_amount exists when payment_option is "partial-payment"
- Override gateway calculation if product has specific payment requirements
- Store payment_option in order for reference

---

## Summary

The order calculation system is **multi-layered** with:

- **Frontend**: Real-time user feedback
- **Backend**: Security and validation
- **Database**: Persistence and integrity

All calculations follow **strict business rules** to ensure:

- ✅ Accurate pricing
- ✅ Fraud prevention
- ✅ Coupon validity
- ✅ Payment gateway compliance
- ✅ Data integrity

---

**End of Report**
