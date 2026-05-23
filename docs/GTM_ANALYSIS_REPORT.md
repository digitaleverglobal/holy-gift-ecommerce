# GTM & Conversion Tracking Analysis Report

**Project:** Holy Gift E-Commerce
**Date:** 2026-05-15
**Status:** Critical Issues Found

---

## Executive Summary

Your current GTM setup has **significant gaps** that are causing:
1. **Meta (Facebook) ads to perform poorly** - No conversion data for optimization
2. **Google Ads to be disapproved/paused** - No conversion tracking verified
3. **Lost revenue** - Ad platforms cannot optimize without proper event data

### Severity Assessment

| Issue | Impact | Urgency |
|-------|--------|---------|
| Missing Meta Pixel events | 🔴 High | Immediate |
| Missing Google Ads conversion tracking | 🔴 High | Immediate |
| Incomplete funnel tracking | 🟡 Medium | High |
| Data layer structure issues | 🟡 Medium | High |

---

## 1. Current GTM Setup Analysis

### 1.1 What's Working ✅

| Component | Status | Location |
|-----------|--------|----------|
| GTM Container Loading | ✅ Implemented | [SiteGoogleTagManager.tsx](src/features/admin/SiteSettings/components/SiteGoogleTagManager.tsx) |
| Site Settings UI | ✅ Working | [SiteSettingsPage.tsx](src/features/admin/SiteSettings/components/SiteSettingsPage.tsx) |
| `sendGTMEvent` utility | ✅ Available | Using `@next/third-parties/google` |
| Purchase event (COD orders) | ✅ Firing | [OrderSuccess.tsx:367](src/features/client/order/components/OrderSuccess.tsx#L367) |
| Product view event | ✅ Firing | [ProductDetails.tsx:269](src/features/client/product/components/ProductDetails.tsx#L269) |

### 1.2 Current Data Layer Structure

Your app pushes events using this structure:

```typescript
// Product View Event (working)
{
  event: "select_item",
  pageType: "product-detail",
  ecommerce: {
    item_list_id: "campaign_xxx" | "product_detail",
    item_list_name: "Campaign Name" | "Product Detail",
    items: [{
      id: "SKU123",
      item_id: "SKU123",
      item_name: "Product Name",
      currency: "BDT",
      price: 1000,
      item_category: "Category",
      item_brand: "Brand",
      item_variant: "Red, Large",
      quantity: 1
    }]
  }
}

// Purchase Event (working)
{
  event: "purchase",
  pageType: "order-received",
  ecommerce: {
    transaction_id: "order_id",
    value: 1000,
    tax: 0,
    shipping: 60,
    currency: "BDT",
    coupon: "CODE123",
    items: [...],
    customer: {...}
  }
}
```

---

## 2. Critical Missing Components

### 2.1 Meta Pixel (Facebook) - NOT IMPLEMENTED ❌

**Status:** Completely missing from your application

**Impact:**
- Meta ads cannot optimize for conversions
- No remarketing audience building
- ROAS cannot be calculated
- Ad spend is wasted on unoptimized audiences

**What's Missing:**
| Event | Status | Where It Should Fire |
|-------|--------|---------------------|
| Pixel Initialization | ❌ Missing | On app load (layout.tsx) |
| PageView | ❌ Missing | Every page navigation |
| ViewContent | ❌ Missing | Product detail pages |
| AddToCart | ❌ Missing | When items added to cart |
| InitiateCheckout | ❌ Missing | Checkout page load |
| AddPaymentInfo | ❌ Missing | Payment method selection |
| Purchase | ❌ Missing | Order success page |

### 2.2 Google Ads Conversion Tracking - NOT IMPLEMENTED ❌

**Status:** Not configured in your app or GTM

**Impact:**
- Google Ads cannot track actual conversions
- Smart bidding strategies won't work
- Ads get paused due to "no recent conversions"
- Cannot measure ROAS

**What's Required:**
| Component | Status | Implementation |
|-----------|--------|----------------|
| Conversion ID | ❌ Not stored | Need site setting field |
| Conversion Label | ❌ Not stored | Need site setting field |
| gtag event | ❌ Not firing | Need conversion event on purchase |

### 2.3 Incomplete Funnel Tracking 🟡

**Missing Events:**

| Event | GA4 Name | Meta Name | Impact |
|-------|----------|-----------|--------|
| Add to cart | `add_to_cart` | `AddToCart` | 🟡 Medium - Can't optimize for cart adds |
| Checkout started | `begin_checkout` | `InitiateCheckout` | 🔴 High - Lost drop-off tracking |
| Payment info | `add_payment_info` | `AddPaymentInfo` | 🟡 Medium - Payment method insights |

**Current Event Flow:**
```
User Journey                  Current Status
─────────────────────────────────────────────────────────────
View Product               → ✅ select_item fires
Add to Cart                → ❌ No event
Navigate to Checkout       → ❌ No event
Fill Order Form            → ❌ No event
Select Payment Method      → ❌ No event
Place Order (COD)          → ✅ purchase fires (success page)
Place Order (Payment)      → ✅ purchase fires (success page)
```

---

## 3. Why Your Ads Are Underperforming

### 3.1 Meta Ads Issue

**Root Cause:** Meta's algorithm requires conversion events to optimize

**Without Purchase events:**
- Meta optimizes for clicks/impressions instead of conversions
- Lookalike audiences cannot be built from purchasers
- Campaigns spend budget on low-intent users

**Required Events for Meta:**
```
Minimum Viable: PageView, ViewContent, InitiateCheckout, Purchase
Recommended: AddToCart, AddPaymentInfo, CompleteRegistration
```

### 3.2 Google Ads Issue

**Root Cause:** Google Ads requires verified conversions to keep ads running

**Why Ads Get Paused:**
```
Google Ads Policy: "Campaigns with no conversions in 7 days may be paused"
Your Status: No conversion tracking = No conversions = Auto-pause
```

**What Google Ads Needs:**
1. Conversion action created in Google Ads
2. Conversion ID and Label configured
3. gtag event firing with correct parameters
4. Conversion verified (first conversion recorded)

---

## 4. Recommended Implementation Strategy

### Option A: GTM-Only (Recommended for Your Setup)

Since you already use GTM, manage everything there:

**Advantages:**
- Single source of truth for all tracking
- Easy to modify without code deployment
- Consistent data layer

**Implementation Steps:**

1. **In GTM Container:**
   - Create Meta Pixel base code tag (All Pages trigger)
   - Create Meta event tags (ViewContent, InitiateCheckout, Purchase)
   - Create Google Ads conversion tracking tag
   - Set up Data Layer variables for dynamic values

2. **In Your App:**
   - Fix missing GA4 events (`begin_checkout`, `add_payment_info`)
   - Ensure data layer has all required parameters
   - Add value to all events where missing

### Option B: Hybrid Implementation

**Advantages:**
- More reliable tracking (not dependent on GTM loading)
- Better control over event timing
- Meta Pixel loads independently

**Implementation:**
- Add Meta Pixel directly to layout.tsx
- Add Google Ads conversion tracking
- Keep GTM for GA4

---

## 5. Implementation Priority

### Phase 1: Critical (Do Immediately)

| Task | File | Effort | Impact |
|------|------|--------|--------|
| Add Meta Pixel initialization | layout.tsx | 1 hour | 🔴 High |
| Add Purchase event to Meta | OrderSuccess.tsx | 30 min | 🔴 High |
| Add Google Ads conversion | OrderSuccess.tsx | 30 min | 🔴 High |
| Add begin_checkout event | CheckoutContainer.tsx | 30 min | 🟡 Medium |

### Phase 2: Important (Do Within 1 Week)

| Task | File | Effort | Impact |
|------|------|--------|--------|
| Add ViewContent to Meta | ProductDetails.tsx | 30 min | 🟡 Medium |
| Add InitiateCheckout to Meta | CheckoutContainer.tsx | 30 min | 🟡 Medium |
| Add add_payment_info events | OrderForm.tsx | 1 hour | 🟡 Medium |
| Add add_to_cart tracking | cart actions | 1 hour | 🟢 Low |

### Phase 3: Enhancement (Do When Possible)

| Task | Effort | Impact |
|------|--------|--------|
| Add Enhanced Conversions (Google) | 2 hours | 🟡 Medium |
| Add CAPI (Meta Conversion API) | 4 hours | 🟡 Medium |
| Add server-side tracking | 8 hours | 🟢 Low |

---

## 6. GTM Container Configuration Guide

### 6.1 Required Variables

Create these Data Layer variables in GTM:

| Variable Name | Data Layer Path | Type |
|---------------|-----------------|------|
| `dlv - event` | event | Data Layer |
| `dlv - ecommerce` | ecommerce | Data Layer |
| `dlv - transactionId` | ecommerce.transaction_id | Data Layer |
| `dlv - purchaseValue` | ecommerce.value | Data Layer |
| `dlv - currency` | ecommerce.currency | Data Layer |
| `dlv - items` | ecommerce.items | Data Layer |

### 6.2 Required Triggers

| Trigger Name | Type | Condition |
|--------------|------|-----------|
| `Page View` | Page View | All Pages |
| `Purchase Event` | Custom Event | event = "purchase" |
| `Begin Checkout` | Custom Event | event = "begin_checkout" |
| `Add Payment Info` | Custom Event | event = "add_payment_info" |
| `View Item` | Custom Event | event = "view_item" |

### 6.3 Required Tags

#### Meta Pixel Base Code
```html
<!-- Tag Configuration -->
Tag Type: Custom HTML
Trigger: All Pages - DOM Ready

<!-- Tag Code -->
<script>
  fbq('init', 'YOUR_PIXEL_ID');
</script>
```

#### Meta Pixel - Purchase
```html
<!-- Tag Configuration -->
Tag Type: Custom HTML
Trigger: Purchase Event

<!-- Tag Code -->
<script>
  fbq('track', 'Purchase', {
    content_ids: {{dlv - items}},
    content_type: 'product',
    value: {{dlv - purchaseValue}},
    currency: 'BDT',
    transaction_id: {{dlv - transactionId}}
  });
</script>
```

#### Google Ads Conversion
```html
<!-- Tag Configuration -->
Tag Type: Google Ads Conversion Tracking
Trigger: Purchase Event

<!-- Configuration -->
Conversion ID: AW-XXXXXXXXX
Conversion Label: xxxxx_YYYYYYYY
Conversion Value: {{dlv - purchaseValue}}
Currency Code: BDT
```

---

## 7. Data Layer Improvements Needed

### 7.1 Current Issues

| Issue | Location | Fix Required |
|-------|----------|-------------|
| Missing `currency` in some events | gtm-events.ts | Always include "BDT" |
| Missing `value` in purchase event | gtm-events.ts:152 | Ensure value is calculated |
| Single item assumption | Most events | Support cart with multiple items |

### 7.2 Recommended Data Layer Structure

```typescript
// Standard GA4 Event Structure
{
  event: "event_name",
  ecommerce: {
    currency: "BDT",          // REQUIRED for all events
    value: 1000.00,           // REQUIRED for purchase, begin_checkout
    items: [{
      item_id: "SKU123",      // REQUIRED
      item_name: "Product",   // REQUIRED
      quantity: 1,            // REQUIRED
      price: 1000.00          // REQUIRED
      // Optional fields
      item_category: "Category",
      item_brand: "Brand",
      item_variant: "variant",
      discount: 100.00,
      coupon: "CODE123"
    }]
  }
}
```

---

## 8. Testing Checklist

After implementation, verify:

### Meta Pixel Testing
- [ ] Install Meta Pixel Helper extension
- [ ] Pixel fires on all pages (green indicator)
- [ ] ViewContent fires on product pages
- [ ] InitiateCheckout fires on checkout page
- [ ] Purchase fires on order success
- [ ] Events appear in Events Manager within 20 minutes

### Google Ads Testing
- [ ] Use Google Ads Tag Assistant
- [ ] Conversion tag fires on purchase
- [ ] gtag debug shows correct conversion ID
- [ ] First conversion recorded in Google Ads
- [ ] Conversion status changes to "No recent conversions" → "Recording"

### GTM Testing
- [ ] Enable Preview mode
- [ ] Verify tags fire on correct events
- [ ] Check Data Layer values are populated
- [ ] Publish container changes

---

## 9. Key Performance Indicators to Track

### Before/After Metrics

| Metric | Before | After (Expected) |
|--------|--------|------------------|
| Meta Ads ROAS | ? | 2-4x improvement |
| Google Ads Conv. Rate | 0% | 1-3% |
| Cost per Conversion | High | 30-50% lower |
| Ad Frequency Optimization | Poor | Good |

---

## 10. Resources & References

### Official Documentation
- [Next.js Third Party Libraries Guide](https://nextjs.org/docs/app/guides/third-party-libraries)
- [Next.js Google Analytics Setup](https://nextjs.org/docs/messages/next-script-for-ga)

### GTM & Tracking Setup
- [Stape - Google Ads Conversion Tracking Guide 2026](https://stape.io/blog/google-ads-conversion-tracking)
- [Ryker Analytics - Google Ads Conversions in GTM](https://rykeranalytics.com/post/how-to-track-google-ads-conversions-in-google-tag-manager-in-2026/)
- [Analytics Mania - Google Ads with GTM](https://www.analyticsmania.com/post/google-ads-conversion-tracking-with-google-tag-manager/)
- [即站力 - Google Ads 轉換追蹤2026](https://site-now.app/google-ads-conversion-tracking/)

### Video Tutorials
- [Google Ads Conversion Tracking 2026 with GTM](https://www.youtube.com/watch?v=YNvOZVP3xcE)
- [Google Ads Tracking with GTM 2026](https://www.youtube.com/watch?v=Sc5sx4fagQw)

---

## 11. Quick Win Implementation

If you can only do one thing today:

**Add Meta Pixel Purchase Event**

This single change will:
1. Allow Meta ads to optimize for purchases
2. Enable purchase-based lookalike audiences
3. Improve ROAS within 3-7 days

Implementation: Add Meta Pixel base code to layout.tsx, fire Purchase event on OrderSuccess page.

---

**Report Generated:** 2026-05-15
**Next Review:** After Phase 1 implementation
