# Google Analytics E-commerce Tracking Implementation

## Overview

This implementation adds comprehensive Google Analytics 4 (GA4) e-commerce event tracking to your Next.js application using Google Tag Manager (GTM) and the `@next/third-parties/google` package.

## Events Implemented

### 1. **select_item** Event

Triggered when a customer views a product on:

- Product Details Page (`/products/[slug]`)
- Campaign Product Landing Page (`/campaign/[slug]`)

**When it fires:**

- When the product page loads and a variant is selected
- When the user changes the selected variant
- Includes campaign information if the product is part of an active campaign

**Data sent:**

```javascript
{
  event: "select_item",
  item_list_id: "product_detail" | "campaign_{campaign_id}",
  item_list_name: "Product Detail" | "{Campaign Name}",
  items: [{
    item_id: "{variant_SKU}",
    item_name: "{product_title}",
    item_brand: "{brand_name}",
    item_category: "{category_name}",
    price: {special_price or regular_price},
    quantity: 1,
    item_variant: "{attributes joined with comma}",
    discount: {discount_amount}
  }]
}
```

### 2. **purchase** Event

Triggered when a customer successfully places an order.

**When it fires:**

- After successful order creation
- Before redirecting to payment gateway or success page
- Only fires once per successful transaction

**Data sent:**

```javascript
{
  event: "purchase",
  transaction_id: "{order_id}",
  value: {unit_price * quantity},
  currency: "BDT",
  shipping: {delivery_fee},
  coupon: "{coupon_code}",
  customer_type: "new" | "returning" | undefined,
  items: [{
    item_id: "{variant_SKU}",
    item_name: "{product_title}",
    item_brand: "{brand_name}",
    item_category: "{category_name}",
    price: {unit_price},
    quantity: {quantity},
    item_variant: "{attributes}",
    discount: {total_discount},
    coupon: "{coupon_code}"
  }]
}
```

## Files Modified

### 1. `/src/lib/gtm-events.ts` (NEW)

Central utility file containing all GTM event tracking functions:

- `trackProductView()` - Tracks select_item events
- `trackPurchase()` - Tracks purchase events
- `trackBeginCheckout()` - (Reserved for future use)
- `trackAddPaymentInfo()` - (Reserved for future use)

### 2. `/src/features/client/product/components/ProductDetails.tsx`

- Added `trackProductView` import
- Added `trackPurchase` import
- Added useEffect to track product views when variant changes
- Added purchase tracking in `handlePlaceOrder` function

### 3. `/src/features/client/product/components/ProductLanding.tsx`

- Added `trackProductView` import
- Added `trackPurchase` import
- Added useEffect to track product views when variant changes
- Added purchase tracking in `handlePlaceOrder` function

## How It Works

### Product View Tracking Flow

```
User visits product page
    ↓
Product data loads
    ↓
Variant is selected/loaded
    ↓
useEffect triggers
    ↓
trackProductView() called
    ↓
sendGTMEvent() sends data to GTM dataLayer
    ↓
GTM forwards to Google Analytics
```

### Purchase Tracking Flow

```
User fills order form
    ↓
User clicks "Buy Now"
    ↓
Order validation passes
    ↓
API creates order
    ↓
Order ID received
    ↓
trackPurchase() called
    ↓
sendGTMEvent() sends data to GTM dataLayer
    ↓
GTM forwards to Google Analytics
    ↓
User redirected to payment/success page
```

## Setup Instructions

### 1. Enable Google Tag Manager

Navigate to `/admin/settings/site` and:

1. Toggle "Enable Google Tag Manager"
2. Enter your GTM Container ID (e.g., `GTM-XXXXXXX`)
3. Save changes

### 2. Configure GTM Container

In your Google Tag Manager account:

#### Create Variables

1. Go to **Variables** → **New**
2. Create these built-in variables:
   - Page URL
   - Page Path
   - Event
   - All custom dataLayer variables

#### Create GA4 Configuration Tag

1. Go to **Tags** → **New**
2. Choose **Google Analytics: GA4 Configuration**
3. Enter your GA4 Measurement ID (G-XXXXXXXXXX)
4. Set trigger to **All Pages**
5. Save

#### Create Event Tags

**select_item Event Tag:**

1. **Tags** → **New**
2. Tag Type: **Google Analytics: GA4 Event**
3. Configuration Tag: Select your GA4 Configuration tag
4. Event Name: `select_item`
5. Event Parameters:
   - Add row: `items` → `{{items}}`
   - Add row: `item_list_id` → `{{item_list_id}}`
   - Add row: `item_list_name` → `{{item_list_name}}`
6. Trigger: Custom Event = `select_item`
7. Save

**purchase Event Tag:**

1. **Tags** → **New**
2. Tag Type: **Google Analytics: GA4 Event**
3. Configuration Tag: Select your GA4 Configuration tag
4. Event Name: `purchase`
5. Event Parameters:
   - `transaction_id` → `{{transaction_id}}`
   - `value` → `{{value}}`
   - `currency` → `{{currency}}`
   - `shipping` → `{{shipping}}`
   - `coupon` → `{{coupon}}`
   - `items` → `{{items}}`
6. Trigger: Custom Event = `purchase`
7. Save

### 3. Test Your Implementation

#### Using GTM Preview Mode:

1. In GTM, click **Preview**
2. Enter your website URL
3. Visit a product page
4. Check **Tags Fired** for `select_item` event
5. Complete a test purchase
6. Check **Tags Fired** for `purchase` event

#### Using GA4 DebugView:

1. In GA4, go to **Configure** → **DebugView**
2. Visit your site in preview mode
3. Check for `select_item` and `purchase` events
4. Verify event parameters are correct

## Data Validation Checklist

### select_item Event

- [ ] Fires on product page load
- [ ] Fires when variant changes
- [ ] Contains correct item_id (SKU)
- [ ] Contains correct item_name (product title)
- [ ] Contains price (special or regular)
- [ ] Contains brand and category (if available)
- [ ] Contains variant attributes
- [ ] Contains campaign info (if applicable)

### purchase Event

- [ ] Fires after successful order
- [ ] Contains unique transaction_id (order_id)
- [ ] Contains correct value (product price × quantity)
- [ ] Contains currency = "BDT"
- [ ] Contains shipping cost
- [ ] Contains coupon code (if applied)
- [ ] Contains all item parameters
- [ ] Fires only once per transaction

## Monitoring & Analytics

### Key Reports in GA4

1. **Monetization Overview**

   - Analytics → Reports → Monetization → Overview
   - View total revenue, transactions, average order value

2. **Purchase Events**

   - Analytics → Reports → Monetization → E-commerce purchases
   - See all purchase events with transaction details

3. **Item Views**

   - Analytics → Reports → Engagement → Events
   - Filter for `select_item` event
   - See which products are viewed most

4. **Real-time Tracking**
   - Analytics → Reports → Realtime
   - Monitor events as they happen

## Troubleshooting

### Events Not Showing in GTM Preview

- Check that GTM container ID is correct in Site Settings
- Verify GTM is enabled in Site Settings
- Hard refresh the page (Ctrl+Shift+R)
- Check browser console for errors
- Verify `sendGTMEvent` import is working

### Events Not Showing in GA4

- Verify GA4 Configuration Tag is firing
- Check that GA4 Measurement ID is correct
- Ensure event tags are set up correctly
- Wait 24-48 hours for data to appear in standard reports
- Use DebugView for real-time validation

### Missing Data in Events

- Check browser console logs for "GTM Event - {event_name}"
- Verify product data structure matches expected format
- Ensure variant is selected before tracking
- Check that all required fields are populated

### Duplicate Events

- Verify tracking code isn't called multiple times
- Check useEffect dependencies are correct
- Ensure event doesn't fire on every re-render

## Best Practices

1. **Always test in Preview Mode** before publishing GTM changes
2. **Use DebugView** to verify data quality in real-time
3. **Monitor console logs** during development
4. **Document custom events** if you add more tracking
5. **Set up conversion tracking** in GA4 for purchase events
6. **Create audiences** based on product views and purchases
7. **Set up goals** for purchase events
8. **Monitor data quality** regularly

## Future Enhancements

Additional events you can implement:

- `begin_checkout` - When user scrolls to order form
- `add_payment_info` - When user selects payment method
- `add_shipping_info` - When user selects delivery option
- `view_item_list` - On category/collection pages
- `add_to_cart` - If you add cart functionality
- `remove_from_cart` - If you add cart functionality

## Support

For issues or questions:

1. Check GTM Preview Mode for tag firing
2. Check GA4 DebugView for event data
3. Review browser console for error messages
4. Verify Site Settings GTM configuration
5. Check GOOGLE_TAG_MANAGER_SETUP.md for GTM setup

## Related Documentation

- [GOOGLE_TAG_MANAGER_SETUP.md](./GOOGLE_TAG_MANAGER_SETUP.md) - GTM installation and setup
- [Google Analytics GA4 E-commerce](https://developers.google.com/analytics/devguides/collection/ga4/ecommerce)
- [Google Tag Manager Documentation](https://developers.google.com/tag-manager)
- [@next/third-parties Documentation](https://nextjs.org/docs/app/building-your-application/optimizing/third-party-libraries)
