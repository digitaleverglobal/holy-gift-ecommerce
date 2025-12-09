# GTM Purchase Event Tracking - Implementation Summary

## Overview

Implemented a robust system to track GTM purchase events on the order success page with proper deduplication to prevent duplicate event triggers on page reloads.

## Architecture

### 1. Storage Utility (`src/lib/gtm-purchase-storage.ts`)

Created a centralized utility to manage GTM purchase data in localStorage:

- **`storePendingPurchase(data)`**: Stores purchase event data when order is placed
- **`getPendingPurchase()`**: Retrieves stored purchase data (with 1-hour stale data cleanup)
- **`clearPendingPurchase()`**: Removes purchase data after successful event trigger
- **`hasOrderTriggered(orderId)`**: Checks if order already triggered an event
- **`markOrderAsTriggered(orderId)`**: Marks order as triggered (stores last 100 order IDs)

### 2. Product Details Pages (ProductDetails.tsx & ProductLanding.tsx)

**Changed behavior**: Instead of triggering `trackPurchase` immediately after order creation, now:

1. Stores purchase data in localStorage using `storePendingPurchase()`
2. Includes all necessary data: product, variant, pricing, customer info, order ID
3. Redirects to success page as usual

### 3. Order Success Page (OrderSuccess.tsx)

**New GTM tracking logic**:

1. **First useEffect** (GTM tracking):

   - Checks if order ID exists
   - Verifies order hasn't already triggered event (`hasOrderTriggered()`)
   - Retrieves pending purchase data from localStorage
   - Validates order ID matches pending data
   - Triggers `trackPurchase` event
   - Clears pending purchase data
   - Marks order as triggered to prevent duplicates
   - Runs only once per order, even on page reload

2. **Second useEffect** (order details fetching):
   - Unchanged, fetches order details from API

## Data Flow

```
Order Placement (ProductDetails/ProductLanding)
  ↓
storePendingPurchase() → localStorage
  ↓
Redirect to /order/success?order_id=XXX
  ↓
Order Success Page Loads
  ↓
Check: hasOrderTriggered(order_id)?
  ↓ NO
getPendingPurchase() → Validate order_id matches
  ↓ MATCH
trackPurchase() → Send to GTM dataLayer
  ↓
clearPendingPurchase() + markOrderAsTriggered()
  ↓
✅ Event Triggered Once
  ↓
Page Reload → hasOrderTriggered() returns TRUE → Skip tracking
```

## Benefits

1. **Single Event Trigger**: Purchase event fires exactly once per order
2. **Reload Protection**: Page reloads won't duplicate events
3. **Data Persistence**: Purchase data survives page navigation
4. **Stale Data Cleanup**: Old data (>1 hour) automatically removed
5. **Memory Management**: Only stores last 100 triggered order IDs
6. **Error Handling**: Try-catch blocks prevent localStorage errors
7. **Console Logging**: Clear debugging information

## Testing Checklist

- [ ] Place COD order → Should NOT trigger event immediately
- [ ] Land on success page → Should trigger event once
- [ ] Reload success page → Should NOT trigger event again
- [ ] Check GTM Preview Mode → Verify purchase event structure
- [ ] Check localStorage → `gtm_pending_purchase` should be cleared
- [ ] Check localStorage → Order ID should be in `gtm_triggered_orders` array
- [ ] Place another order with same product → Should trigger again (new order ID)
- [ ] Wait 1+ hour → Old pending data should be auto-removed

## localStorage Keys

- **`gtm_pending_purchase`**: Stores pending purchase data (cleared after trigger)
- **`gtm_triggered_orders`**: Array of order IDs that already triggered events (max 100)

## Console Logs

- "Stored pending purchase data for order: {orderId}"
- "GTM purchase event triggered for order: {orderId}"
- "Marked order as triggered: {orderId}"
- "Cleared pending purchase data"
- "GTM purchase event already triggered for order: {orderId}"
- "No pending purchase data found for order: {orderId}"
- "Removed stale purchase data" (if data >1 hour old)

## Notes

- Works seamlessly with both COD and online payment orders
- Campaign conversion tracking still happens at order placement
- All GTM event structure remains unchanged (nested ecommerce format)
- No breaking changes to existing functionality
- Fully type-safe with TypeScript interfaces
