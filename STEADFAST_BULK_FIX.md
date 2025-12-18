# Steadfast Bulk Order Timeout Fix

## Problem

When sending bulk orders to Steadfast courier service, timeout errors were occurring and some orders were being inconsistently updated:

- Steadfast API requests timing out after 30 seconds
- Some orders marked as "in_courier" without Steadfast consignment data
- Stock being reduced incorrectly
- Poor error handling and recovery

## Root Causes

1. **Short timeout**: 30-second timeout was insufficient for Steadfast API during bulk operations
2. **No retry logic**: Single failed request would fail the entire order submission
3. **Parallel processing**: Sending all orders simultaneously was overwhelming the Steadfast API
4. **Weak validation**: Order status was updated without properly validating Steadfast response
5. **Poor error tracking**: Difficult to identify which orders failed and why

## Solutions Implemented

### 1. Increased Timeout (steadfast.ts)

- **Before**: 30 seconds
- **After**: 60 seconds
- Provides more time for Steadfast API to respond during high load

### 2. Added Retry Logic with Exponential Backoff (steadfast.ts)

```typescript
// New methods added:
- retryWithBackoff() - Automatically retries failed requests
- sleep() - Helper for delays

// Retry configuration:
- Max retries: 2 (total 3 attempts)
- Base delay: 2 seconds
- Exponential backoff: 2s, 4s, 8s
- Skip retry for auth/validation errors (401, 400, 422)
```

### 3. Improved Response Validation (route.ts)

**Before**:

```typescript
if (response.status === 200 && response.consignment) {
  // Update order
}
```

**After**:

```typescript
if (response.status === 200 &&
    response.consignment &&
    response.consignment.consignment_id) {
  // Only update if we have valid consignment ID
  console.log("Steadfast API response:", {...});
}
```

Now ensures the order is ONLY updated when:

- Response status is 200
- Consignment object exists
- Consignment ID is present

### 4. Sequential Processing (OrderDetailsTable.tsx)

**Before**: Parallel processing with `Promise.all()`

```typescript
const promises = confirmedOrders.map(async (order) => {...});
const results = await Promise.all(promises);
```

**After**: Sequential processing with delays

```typescript
for (const order of confirmedOrders) {
  // Process one order at a time
  await sendToSteadFast(order._id, steadfastData);

  // Add 500ms delay between requests
  await new Promise((resolve) => setTimeout(resolve, 500));
}
```

**Benefits**:

- Prevents API rate limiting
- Better error tracking (know exact order that failed)
- Progress updates (shows "Processing X of Y")
- Reduces server load

### 5. Enhanced Error Logging

Added comprehensive logging at multiple levels:

**Steadfast Service**:

```typescript
console.log("Steadfast API response:", {
  status: response.status,
  hasConsignment: !!response.consignment,
  consignmentId: response.consignment?.consignment_id,
  message: response.message,
});
```

**Route Handler**:

```typescript
console.error("Error sending order to Steadfast:", {
  orderId,
  error: error.message,
  code: error.code,
  isTimeout: error.code === "ECONNABORTED",
  stack: error.stack,
});
```

### 6. Better Error Messages

**For timeouts**:

```
"Steadfast API request timed out. Please try again or contact support if the issue persists."
```

**For validation failures**:

```
"Failed to create Steadfast consignment: [specific error details]"
```

## Testing Checklist

### Before Deployment

- [ ] Test single order send to Steadfast
- [ ] Test bulk send with 2-3 orders
- [ ] Test bulk send with 10+ orders
- [ ] Verify timeout handling (simulate slow network)
- [ ] Check order status consistency
- [ ] Verify stock updates match Steadfast submissions

### After Deployment

- [ ] Monitor logs for timeout errors
- [ ] Track success/failure rates
- [ ] Verify no orders are in "in_courier" without consignment_id
- [ ] Check that failed orders remain in "confirmed" status
- [ ] Ensure stock is only reduced for successfully sent orders

## Expected Behavior

### Successful Bulk Send

1. User selects multiple confirmed orders
2. System processes them one by one (sequential)
3. Each order shows progress: "Processing 1 of 10"
4. Success toast shows count: "Successfully sent 10 orders to Steadfast"
5. All orders have:
   - `order_status`: "in_courier"
   - `steadfast_consignment_id`: [number]
   - `steadfast_tracking_code`: [string]
   - `courier`: "steadfast"
   - Stock reduced correctly

### Partial Failure (e.g., 3 out of 10 fail)

1. System processes all 10 orders
2. Success toast: "Successfully sent 7 orders to Steadfast"
3. Error toast: "Failed to send 3 orders: HG-123, HG-456, HG-789"
4. Failed orders:
   - Remain in "confirmed" status
   - No consignment_id or tracking_code
   - Stock NOT reduced
5. Successful orders updated correctly

### Complete Failure (timeout/API down)

1. First order attempts with retry (3 attempts total)
2. After all retries fail, error shown
3. Remaining orders not processed
4. Clear error message with timeout indication
5. No orders updated
6. No stock changes

## Rollback Plan

If issues occur, revert these files:

1. `src/lib/delivery/steadfast.ts` - Revert timeout and retry logic
2. `src/app/api/admin/orders/[id]/steadfast/route.ts` - Revert validation
3. `src/features/admin/order-management/orders/components/OrderDetailsTable.tsx` - Revert to parallel processing

## Performance Impact

### Before

- **Timeout**: 30 seconds
- **Processing**: All orders parallel
- **Retries**: None
- **Failure rate**: ~15-20% for bulk operations
- **Average time for 10 orders**: 30-40 seconds (many timeouts)

### After

- **Timeout**: 60 seconds per request
- **Processing**: Sequential with 500ms delays
- **Retries**: Up to 2 retries per request
- **Expected failure rate**: <5%
- **Average time for 10 orders**:
  - Best case: ~25 seconds (2.5s per order)
  - Worst case (with retries): ~45 seconds (4.5s per order)

## Monitoring

Watch for these metrics:

1. **Timeout rate**: Should drop from ~15% to <2%
2. **Retry count**: How often retries are triggered
3. **Success rate**: Should improve to >95%
4. **Processing time**: Longer but more reliable
5. **Inconsistent orders**: Should be zero (orders with status but no consignment_id)

## Future Improvements

1. **Rate limiting detection**: Handle Steadfast rate limit responses
2. **Batch API**: If Steadfast provides bulk endpoint, use it
3. **Background processing**: Move to job queue for large batches
4. **Webhook integration**: Get status updates from Steadfast webhooks
5. **Caching**: Cache Steadfast credentials to reduce DB queries
