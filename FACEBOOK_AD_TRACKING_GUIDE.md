# Facebook Ad Tracking Feature - Implementation Guide

## 📋 Overview

This feature enables tracking of Facebook ad campaigns that generate orders on your e-commerce platform. It captures Facebook ad parameters from URL and stores them with each order, allowing you to:

- **Track ROI**: Know which Facebook campaigns generate actual revenue
- **Filter Orders**: Find orders from specific campaigns/ads
- **Performance Analysis**: Compare campaign effectiveness
- **Manual Entry**: Add tracking data for phone/POS orders

## 🔧 Implementation Details

### Files Modified/Created

#### Database & Types
- ✅ `src/features/admin/orders/types/orderType.ts` - Added `IFacebookAdTracking` interface
- ✅ `src/features/admin/orders/schema/orderSchema.ts` - Added `facebook_tracking` field with indexes
- ✅ `src/features/admin/order-management/orders/types/index.ts` - Updated `OrderDetailsProps`
- ✅ `src/features/admin/order-details/types/api-types.ts` - Updated `IOrderDetailsResponse`

#### Core Logic
- ✅ `src/lib/facebook-tracking/facebookTracking.ts` - Facebook tracking utility functions
- ✅ `src/hook/useFacebookTracking.ts` - React hooks for tracking
- ✅ `src/components/FacebookTrackingInitializer.tsx` - Client-side initialization

#### API Updates
- ✅ `src/app/api/order/route.ts` - Accept and store Facebook tracking data
- ✅ `src/app/api/admin/order-management/route.ts` - Support filtering by Facebook IDs
- ✅ `src/app/api/admin/orders/[id]/route.ts` - Retrieve and update tracking data

#### Frontend Components
- ✅ `src/components/Shared/FacebookTrackingBadge.tsx` - Display component
- ✅ `src/features/admin/order-management/orders/components/FacebookTrackingFilter.tsx` - Filter component
- ✅ `src/features/admin/order-management/orders/components/FacebookTrackingEditor.tsx` - Edit component
- ✅ `src/features/client/checkout/components/CheckoutContainer.tsx` - Cart checkout with tracking
- ✅ `src/features/client/product/components/ProductLanding.tsx` - Product checkout with tracking
- ✅ `src/features/client/product/components/ProductDetails.tsx` - Product details checkout with tracking

#### Store & Constants
- ✅ `src/features/admin/order-management/orders/utils/order-query-store.ts` - Added Facebook filter fields
- ✅ `src/features/admin/order-management/orders/utils/constant.ts` - Added filter keys
- ✅ `src/features/admin/order-management/orders/components/FilterComponent.tsx` - Parse Facebook filters
- ✅ `src/app/layout.tsx` - Added tracking initializer

### Database Schema Changes

```typescript
// Added to Order schema:
facebook_tracking: {
  ad_account_id: String,    // Facebook Ad Account ID (indexed)
  campaign_id: String,      // Facebook Campaign ID (indexed)
  adset_id: String,         // Facebook Ad Set ID (indexed)
  ad_id: String,            // Facebook Ad ID (indexed)
  click_id: String,         // Facebook Click ID (fbclid) (indexed)
  captured_at: Date,        // When tracking data was captured
}
```

## 🚀 How It Works

### 1. Customer Journey

```
┌─────────────────────────────────────────────────────────┐
│  Customer clicks Facebook Ad                             │
│  URL contains: fbclid, utm_id, utm_campaign, etc.       │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  Customer lands on website                                │
│  FacebookTrackingInitializer captures URL parameters     │
│  Data stored in sessionStorage                            │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  Customer browses and adds products to cart              │
│  Tracking data persists in sessionStorage                │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  Customer completes checkout                             │
│  Facebook tracking data included in order creation API  │
│  Data saved to database with the order                   │
└─────────────────────────────────────────────────────────┘
```

### 2. Admin Usage

#### View Facebook Tracking in Order List
- Facebook tracking shows as a blue badge with Facebook icon
- Hover over badge to see full tracking details
- Displays campaign ID, ad account ID, ad set ID, and ad ID

#### Filter Orders by Facebook Tracking
- Use the Facebook Ad Tracking filter in the filter panel
- Filter by any of: Ad Account ID, Campaign ID, Ad Set ID, Ad ID
- Supports partial matching (e.g., enter last few digits)

#### Edit Facebook Tracking Data
- Open order details
- Click edit button next to Facebook tracking section
- Manually add/update tracking IDs
- Useful for phone orders where customer mentions which ad

## 📝 Configuration

### Facebook Ads Manager Setup

To enable automatic tracking, configure your Facebook ads:

1. **Enable URL Parameters** in your ad settings
2. **Use Dynamic Parameters** in your ad URLs:
   - `{ad.id}` - Ad ID
   - `{campaign.id}` - Campaign ID
   - `{adset.id}` - Ad Set ID
   - `{adaccount.id}` - Ad Account ID

3. **Example URL Format**:
   ```
   https://yoursite.com/campaign/your-product?
   utm_medium=paid
   &utm_source=fb
   &utm_id={adaccount_id}
   &utm_campaign={campaign.id}
   &utm_content={adset.id}
   &utm_term={ad.id}
   &fbclid={fbclid}
   ```

### Automatic vs Manual Tracking

#### Automatic Tracking (Default)
- Works automatically when customers come from Facebook ads
- No additional setup needed beyond Facebook Ads Manager
- Captured via URL parameters

#### Manual Entry
- Use the Facebook Tracking Editor in order details
- Enter IDs manually for phone/POS orders
- Update tracking data if needed

## 🔍 Query Parameters Mapping

| URL Parameter | Field | Description |
|--------------|-------|-------------|
| `utm_id` | `ad_account_id` | Facebook Ad Account ID |
| `utm_campaign` | `campaign_id` | Facebook Campaign ID |
| `utm_content` | `adset_id` | Facebook Ad Set ID |
| `utm_term` | `ad_id` | Facebook Ad ID |
| `fbclid` | `click_id` | Facebook Click ID |

## 🛠️ Usage Examples

### Finding Orders from a Specific Campaign

1. Go to Order Management
2. Open Facebook Ad Tracking filter
3. Enter Campaign ID (e.g., `120250027041110614`)
4. Click Apply
5. View all orders from that campaign

### ROI Calculation

```javascript
// Get orders from specific campaign
const campaignOrders = await OrderModel.find({
  "facebook_tracking.campaign_id": "120250027041110614"
});

// Calculate total revenue
const totalRevenue = campaignOrders.reduce((sum, order) => 
  sum + order.grand_total, 0
);

// Compare with Facebook ad spend
const roi = (totalRevenue - adSpend) / adSpend * 100;
```

## ⚠️ Important Notes

1. **Session Storage**: Tracking data persists in browser session storage (30 minutes)
2. **Optional Fields**: All tracking fields are optional - orders work without them
3. **Historical Data**: Existing orders won't have tracking data unless added manually
4. **Privacy**: Tracking data is only used for analytics, not for customer identification

## 🔮 Future Enhancements

Potential additions to consider:
- [ ] Facebook Conversions API integration
- [ ] ROI dashboard for campaigns
- [ ] Automated daily reports per campaign
- [ ] Campaign performance comparison
- [ ] Customer journey attribution
- [ ] Multi-touch attribution support

## 📝 Changelog

### August 21, 2026 - v1.0.1
**Bug Fix**: Fixed Facebook tracking data not being sent from product checkout flows
- Added Facebook tracking code to `ProductLanding.tsx` component
- Added Facebook tracking code to `ProductDetails.tsx` component
- Both components now properly retrieve tracking data from sessionStorage and include it in API requests
- All checkout flows (cart, product landing, product details) now consistently send Facebook tracking data

### August 21, 2026 - v1.0.0
**Initial Release**: Complete Facebook Ad Tracking implementation
- Database schema with indexed tracking fields
- Client-side tracking initialization and sessionStorage management
- API endpoints for storing and retrieving tracking data
- Admin components for viewing, filtering, and editing tracking data
- Support for all Facebook ad parameters (fbclid, utm_campaign, utm_id, etc.)

## 📞 Support

If you encounter issues:
1. Check browser console for Facebook tracking initialization logs
2. Verify URL parameters contain expected values
3. Check database indexes are created
4. Ensure API is receiving and storing tracking data
5. For product checkout issues, verify `facebook_tracking` is being sent in the API request

---

**Implementation Date**: August 21, 2026
**Feature Version**: 1.0.1
**Status**: ✅ Complete and Ready for Use
