# Holy Gift E-Commerce: Product, Inventory, Order, and Payment Architecture

> Source-grounded engineering documentation. An item described as **not implemented** was searched for in the repository but has no production implementation in the analyzed paths. This document describes the code as it exists on 2026-08-03; it does not describe an intended design.

## Table of contents

1. [Executive architecture summary](#1-executive-architecture-summary)
2. [Product architecture](#2-product-architecture)
3. [Variant and attribute system](#3-variant-and-attribute-system)
4. [Pricing, campaigns, offers, shipping, and tax](#4-pricing-campaigns-offers-shipping-and-tax)
5. [Inventory management](#5-inventory-management)
6. [Cart and checkout](#6-cart-and-checkout)
7. [Storefront order creation](#7-storefront-order-creation)
8. [Order and order-item lifecycle](#8-order-and-order-item-lifecycle)
9. [Payments](#9-payments)
10. [Coupons](#10-coupons)
11. [API reference](#11-api-reference)
12. [Database relationships](#12-database-relationships)
13. [Sequence diagrams](#13-sequence-diagrams)
14. [Extracted business rules](#14-extracted-business-rules)
15. [Architecture and security review](#15-architecture-and-security-review)
16. [Implementation roadmap](#16-implementation-roadmap)
17. [Multi-channel compatibility decision](#17-multi-channel-compatibility-decision)

## 1. Executive architecture summary

The application is a Next.js 15 App Router monolith using React 19, TypeScript, Mongoose 8, MongoDB, NextAuth, Zod, Zustand, DigitalOcean Spaces/S3-compatible storage, SSLCommerz, bKash, and Steadfast. The dependency and script definitions are in [`package.json`](../package.json), the MongoDB connection is in [`src/database/db.ts`](../src/database/db.ts), and central model registration is in [`src/database/models.ts`](../src/database/models.ts).

The core commerce flow is:

```mermaid
flowchart LR
    P[Product] --> V[ProductVariant]
    V --> VA[VariantAttribute]
    VA --> A[Attribute / AttributeItem]
    V --> C[Local Zustand cart]
    C --> O[POST /api/order]
    O --> OI[OrderItem snapshots]
    O --> PG[COD / SSLCommerz / bKash]
    O --> S[Confirmed order sent to Steadfast]
    S -->|successful consignment| D[Deduct variant stock]
```

The most important operational characteristics are:

- A product owns descriptive and product-level price fields. Stock, SKU, barcode, unit cost, and purchasable option combinations live on `ProductVariant`.
- Every normal product creation automatically creates one `base` variant with stock `0`.
- The active storefront cart is primarily persisted in browser `localStorage` by Zustand. A MongoDB cart API also exists, but it is a separate mechanism and no guest-to-user merge is implemented.
- The storefront sends variant IDs, quantities, unit prices, discounted subtotal, coupon amounts, free-delivery eligibility, and even payment status to `POST /api/order`. The server does not recompute authoritative prices or coupon applicability.
- Order creation does not validate stock, reserve stock, deduct stock, or use a MongoDB transaction.
- Stock is normally deducted only after a confirmed order is successfully submitted to Steadfast. Those deductions allow negative stock and are non-transactional.
- The code has overlapping order-update and return paths with different rules. Some cancellation and return paths restore stock even when no corresponding deduction is proven.
- There is no separate inventory, warehouse, reservation, tax, refund, or payment-transaction ledger model.

### 1.1 Implemented versus absent capabilities

| Capability                          | Actual state                                                                                                            |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Product/category/brand              | Implemented with ObjectId references                                                                                    |
| Collections linked to products      | **Not implemented**; collection documents are standalone                                                                |
| Variant options                     | Implemented through `VariantAttribute` junction documents                                                               |
| Product tags/custom fields/metadata | **Not implemented**                                                                                                     |
| SEO                                 | Only slug plus page metadata derived from title/descriptions                                                            |
| Multiple images                     | Product and variant string arrays; first image is the UI thumbnail convention                                           |
| Campaign membership                 | Implemented by campaign-to-variant references and boolean denormalization                                               |
| Campaign price                      | Campaign has price fields, but storefront pricing uses variant regular/special price rather than campaign `offer_price` |
| Tax/VAT                             | **Not implemented**; analytics explicitly reports tax `0`                                                               |
| Multi-currency                      | **Not implemented**; gateways and analytics use BDT                                                                     |
| Warehouse/bin/location inventory    | **Not implemented**                                                                                                     |
| Reserved/available/incoming stock   | **Not implemented**; only `ProductVariant.stock` exists                                                                 |
| Backorders                          | No explicit model/rule; negative stock is possible in courier flows                                                     |
| Low-stock alert                     | Counts/report filters exist; no alerting workflow                                                                       |
| Guest/user persisted cart           | Implemented, but via two separate cart mechanisms                                                                       |
| Cart merge                          | **Not implemented**                                                                                                     |
| Per-user coupon limits              | **Not implemented**                                                                                                     |
| Refund gateway API/ledger           | **Not implemented**                                                                                                     |
| Product cache/search index service  | **Not implemented**; MongoDB queries are direct                                                                         |

## 2. Product architecture

### 2.1 Product schema

The authoritative schema is `IProduct`/`productSchema` in [`src/features/admin/products/schema/product.schema.ts`](../src/features/admin/products/schema/product.schema.ts).

| Field                      | MongoDB type and rule                           | Meaning                                 |
| -------------------------- | ----------------------------------------------- | --------------------------------------- |
| `title`                    | String, required, trimmed, 2-200                | Display name                            |
| `category_id`              | ObjectId -> `Category`, required                | One direct category                     |
| `brand`                    | ObjectId -> `Brand`, optional in Mongoose       | One brand                               |
| `subtitle`                 | String, max 150                                 | Optional subtitle                       |
| `short_description`        | String, max 500                                 | Card/metadata copy                      |
| `long_description`         | String                                          | Full rich description                   |
| `images`                   | String array, default `[]`                      | Relative or full media paths            |
| `slug`                     | String, required, lowercase, `/^[a-z0-9-]+$/`   | Unique route identifier                 |
| `regular_price`            | Number, required, minimum 0                     | Product-level fallback price            |
| `special_price`            | Number, minimum 0 and less than regular         | Product-level sale price                |
| `shipping_weight`          | Number, minimum 0                               | Copied to base variant on create        |
| `type`                     | `single`, `combo`, or `raw-material`            | Product behavior classification         |
| `status`                   | `active` or `inactive`, default active          | Visibility switch                       |
| `is_campaigned_product`    | Boolean                                         | Denormalized campaign membership        |
| `payment_option`           | `partial-payment`, `full-payment`, `no-payment` | Advance-payment policy                  |
| `partial_payment_amount`   | Number > 0 when partial payment                 | Per-unit advance amount                 |
| `is_add_to_cart`           | Boolean                                         | UI cart enablement flag                 |
| `offer_products`           | Embedded object                                 | Offer granted after buying this product |
| `created_at`, `updated_at` | Timestamps                                      | Audit dates                             |

The TypeScript interface declares `SKU`, but the Mongoose field is commented out. Barcode is also commented out at product level. SKU and barcode are therefore variant concerns in persisted data.

No product schema fields exist for tags, arbitrary metadata, custom fields, SEO title/description, tax class, vendor, collection membership, dimensions, or deletion timestamps.

### 2.2 Category, brand, and collection relationships

- [`categorySchema`](../src/features/admin/categories/schema/categorySchema.ts) stores `title`, unique `slug`, descriptions, image, and optional `parent_category -> Category`. A product has exactly one direct category; ancestry is traversed only where coupon logic needs it.
- [`brandSchema`](../src/features/admin/brands/schema/brand.schema.ts) stores unique slug, translation, priority, media, and active/inactive status. Product queries populate the brand, but product visibility does not automatically follow brand status.
- [`collectionSchema`](../src/features/admin/collections/schema/collection.schema.ts) stores presentation fields and status. Neither Product nor Collection contains a foreign key to the other. The collection management feature is not a product collection membership system.

### 2.3 Slug and SEO behavior

`productSchema.pre("save")` generates a slug from `title` only if `slug` is absent. It lowercases, removes non-word characters, changes whitespace to hyphens, and trims. The unique slug index catches collisions; the hook does not append a suffix.

The normal admin create form sends a slug, and `POST /api/admin/products` manually checks for an existing slug. `PUT /api/admin/products/[id]` also performs a duplicate check. Because `findByIdAndUpdate` does not execute the `save` hook, changing a title alone does not regenerate the slug.

Product page metadata in [`src/app/(product-details)/product/[slug]/page.tsx`](<../src/app/(product-details)/product/[slug]/page.tsx>) uses:

```text
title       = "<product.title> - HolyGift"
description = short_description || long_description || ""
```

There are no canonical URL, Open Graph product, structured-data, SEO keyword, or per-product metadata fields.

### 2.4 Images and thumbnails

Product images are uploaded by `uploadMultipleToSpaces()` from [`src/lib/uploadToCloud.ts`](../src/lib/uploadToCloud.ts). Create stores returned relative paths under `products`; offer images use `offer-images`; variant images use `products/variants`.

The data model has no dedicated thumbnail. UI components use `images[0]` as the main image. `MultiImageUpload` explicitly allows ordering and labels the first image as main. Variant UI prefers `variant.image_url[0]`, then falls back to the product image.

Product update receives `keepExistingImages`, deletes removed objects from Spaces best-effort, uploads new files, and replaces `images`. It also copies the final product image array to the base variant. Variant-specific images are not inherited or updated.

### 2.5 Create flow

`POST /api/admin/products` in [`src/app/api/admin/products/route.ts`](../src/app/api/admin/products/route.ts):

1. Requires a NextAuth session, but does not check the documented admin/superadmin role.
2. Parses multipart `FormData` manually.
3. Parses numeric fields and JSON offer data. Although `createProductSchema` is imported, it is never invoked; Mongoose validation is the effective server validation.
4. Rejects a duplicate supplied slug.
5. Uploads product and offer media before database creation.
6. Creates the Product document.
7. Calls `generateUniqueSKU("base")` from [`src/utils/skuGenerator.ts`](../src/utils/skuGenerator.ts).
8. Creates a base variant with copied prices/images/weight, `stock: 0`, `unit_price: regular_price`, and unit `piece`.
9. Populates category and brand and returns HTTP 201.

This is not transactional. If product creation succeeds and base-variant creation fails, an orphan product remains. If database creation fails after media upload, uploaded files are not compensated.

### 2.6 Update flow

`PUT /api/admin/products/[id]`:

1. Requires a session and returns an empty success in safe mode.
2. Loads the existing product and manually parses multipart input.
3. Checks duplicate SKU even though Product does not persist SKU, then checks slug.
4. Deletes removed image objects before the database update.
5. Uploads new objects.
6. Runs `findByIdAndUpdate(..., {runValidators: true})`.
7. Copies only images to the base variant.

Product price, weight, and payment changes are not propagated to the base variant. The imported `updateProductSchema` is not used. Because external files are deleted before MongoDB succeeds, a failed update can leave the old document pointing at deleted media.

### 2.7 Status and deletion

`PATCH /api/admin/products/[id]/status` prevents deactivation when `is_campaigned_product` is true. `DELETE /api/admin/products/[id]` also refuses campaigned products, then performs a hard-delete transaction over:

- variant attributes;
- purchase items;
- stock-adjustment items;
- variants;
- combo relationships in either direction;
- the product itself.

Spaces images are deleted after the transaction, best-effort. There is no soft delete or recovery. Order items are deliberately not deleted, but their variant references become dangling because variant deletion does not check historical orders. Campaign references, highlight-product references, carts, customer offers, and product offer arrays are not all included in the cascade.

### 2.8 Search, filter, sort, and pagination

Both public `GET /api/products` and admin `GET /api/admin/products` support `page`, `limit` (1-100), arbitrary `sort`, `order`, search, status, type, category, brand, and min/max price.

- Search uses unescaped case-insensitive regular expressions over title and descriptions. It does **not** use the schema's text index.
- Price filters prefer a present `special_price`; otherwise they compare `regular_price`.
- Default sorting is `created_at DESC`.
- Pagination is `skip((page-1)*limit)` plus `limit` and a separate count.
- Public listing does not automatically add `status: active`; callers must request it. An omitted status can expose inactive products.
- Public listing overwrites each returned product price using the first encountered non-base variant after variants are sorted newest-first. Filtering/counting happened on product-level prices, so displayed price may not satisfy the requested price range.
- The sort field is client-controlled and is not allowlisted.

The schema defines a text index and several single-field indexes, but regex queries normally cannot use the text index and leading wildcard patterns can scan the collection.

### 2.9 Featured, new, best-selling, related, upsell, and cross-sell

- Featured/highlighted products are explicitly curated through `HighlightProductType` and `HighlightProduct`, exposed by `GET /api/highlight-products`. Display order is persisted and active products are enforced in the aggregation.
- Some components named `FeaturedProducts` simply fetch recent/default `/api/products`; the name does not imply a product flag.
- “New arrivals” has no domain flag. Default `created_at DESC` can be used as a recency approximation.
- Best-selling products exist in reporting/dashboard aggregation, not as a storefront product-selection rule.
- [`RelatedProducts`](../src/features/client/product/components/RelatedProducts.tsx) fetches the same category, excludes the current ID, and takes four. There is no scoring or explicit relationship table.
- “Upsell” exists as an admin order-source classification and agent-incentive rule, not a product recommendation relation.
- Cross-sell is not implemented. Product `offer_products` grants a future customer offer but is not a general cross-sell graph.

### 2.10 Caching and indexes

There is no product cache service. Product APIs query MongoDB on every request, and most client requests do not define a stable revalidation strategy. The only dedicated cache found is order-management cache code, not product caching.

Product indexes are: title, unique slug, category, brand, status, type, created date, regular price, campaign flag, and one text index. Important query shapes still lack compound indexes such as `{status, category_id, created_at}` and `{status, brand, created_at}`.

## 3. Variant and attribute system

### 3.1 Schemas and linkage

[`productVariantSchema`](../src/features/admin/products/schema/productVariant.schema.ts) links each variant to its parent by required `product_id -> Product`.

| Field                   | Rule                                              |
| ----------------------- | ------------------------------------------------- |
| `product_id`            | Required Product reference                        |
| `SKU`                   | Required, uppercase, unique                       |
| `regular_price`         | Required, >= 0                                    |
| `special_price`         | Optional, >= 0 and less than regular              |
| `stock`                 | Required, default 0; schema itself has no minimum |
| `image_url`             | String array                                      |
| `barcode`               | Optional, unique sparse                           |
| `unit_price`            | Required cost field, >= 0, default 0              |
| `product_unit`          | Required, default `piece`                         |
| `shipping_weight`       | Optional, >= 0                                    |
| `variant_type`          | `base` or `variant`                               |
| `is_campaigned_product` | Denormalized campaign flag                        |

Attributes use three collections:

- [`Attribute`](../src/features/admin/attributes/schema/attribute.schema.ts): globally unique `attribute_name`, such as Color.
- [`AttributeItem`](../src/features/admin/attributes/schema/attributeItem.schema.ts): globally unique `item_name` plus `attribute_id`. Global uniqueness means two attributes cannot both have an item called “Large” or “Black”.
- [`VariantAttribute`](../src/features/admin/products/schema/variantAttribute.schema.ts): `variant_id`, `attribute_id`, `attribute_item_id`, with a unique triple.

Color, size, and material have no special schema behavior; they are ordinary Attribute documents.

### 3.2 Variant generation and validation

The UI in `ProductVariantsManager.tsx` builds combinations, but the server does not generate a Cartesian product from attribute definitions. It accepts already-expanded variant records and creates their junction rows.

`POST /api/products/variants` and its admin copy support multipart bulk, JSON bulk, and JSON single creation. SKU is always randomized by `generateUniqueSKU`; a supplied SKU is ignored on create. The generator chooses a five-digit random suffix, queries Product and ProductVariant, and retries up to 1,000 times. Uniqueness is ultimately protected by the variant unique index.

Important behavior differences:

- JSON bulk is Zod-validated, but omits required `unit_price` and `product_unit`; Mongoose defaults `unit_price` to 0 and `product_unit` to piece.
- Multipart creation is manually parsed and not passed through the Zod schema.
- Variant creation and attribute-junction creation are not transactional. A bad attribute can leave a created variant with missing mappings.
- A product may have only one base variant by application check, but there is no compound unique database index on `{product_id, variant_type: base}`.
- `stock` has `min(0)` in Zod create validation, but no Mongoose minimum, and multiple stock mutation paths bypass Zod.

### 3.3 Default and frontend selection

Product-specific variants are returned newest-first by `GET /api/admin/products/[id]/variants`. `ProductDetails` sets `selectedVariant` to `variantsWithAttributes[0]`. The UI hides base variants when more than one record exists, but initial selection can still be the hidden base variant. There is no `is_default` field or deterministic default-selection business rule.

The UI selection algorithm is variant-centric, not option-centric:

1. Fetch all variants for the product.
2. Fetch each non-base variant's attributes separately (N+1 requests).
3. Render each variant as one clickable option card.
4. Store the clicked full variant as `selectedVariant`.
5. Send only its `_id` and the displayed attributes into the cart/order.

There is no algorithm that accepts a set such as `{Color: Red, Size: M}` and queries a matching variant. There are no variant-specific URLs or query parameters; product URLs remain `/product/[product.slug]`.

### 3.4 Variant reads, updates, and deletion

The public-looking `/api/products/variants` family returns variant and attribute data. Mutating `PUT` and `DELETE` handlers under `/api/products/variants/[id]`, and POST attribute handlers, import auth helpers but do not call them. They are therefore unauthenticated in their actual code. Admin duplicates do authenticate.

Variant deletion transactionally deletes VariantAttribute rows and the variant only. It does not protect PurchaseItem, StockAdjustmentItem, Cart, OrderItem, Campaign, Combo, or Manufacture references. A base variant can be deleted; no fallback is recreated.

### 3.5 Price, image, stock, and parent inheritance

Inheritance occurs only when the base variant is first created and when product images are updated. Normal variants do not inherit changes. Storefront price precedence is:

```text
variant.special_price || variant.regular_price || product.special_price || product.regular_price
```

Because JavaScript `||` treats `0` as absent, a valid zero special price falls through. Stock and barcode are always variant-level. Product status is checked inconsistently: variant search filters inactive parents, while direct variant-by-ID does not.

## 4. Pricing, campaigns, offers, shipping, and tax

### 4.1 Stored price types

| Price concept           | Storage                         | Used for storefront order?                                            |
| ----------------------- | ------------------------------- | --------------------------------------------------------------------- |
| Product regular/special | Product                         | Fallback only                                                         |
| Variant regular/special | ProductVariant                  | Primary displayed/sent selling price                                  |
| Variant unit price      | ProductVariant                  | Cost/accounting field; not selling-price priority                     |
| Campaign regular/offer  | Campaign                        | Stored and validated, but not applied by ProductDetails/order API     |
| Coupon discount         | Coupon plus copied Order fields | Calculated client-side/public validation, then trusted by order API   |
| Customer offer          | Customer embedded offers        | Calculated client-side, then trusted by order API                     |
| Order/item price        | Order and OrderItem             | Historical snapshot, but based on client input at storefront checkout |

There is no price-history collection. Editing a product or variant overwrites current values. Orders retain `unit_price`, subtotal, coupon/offer breakdown, and totals, which provides an order-time snapshot but not a general price audit.

### 4.2 Campaign behavior

[`Campaign`](../src/features/admin/campaigns/schema/campaign.schema.ts) references one or more variant IDs, has active/inactive/expired state, ending date, presentation media, `regular_price`, and `offer_price`. Creating/activating campaigns marks referenced variants and their parent products with `is_campaigned_product`.

`GET /api/products/[slug]/campaigns` returns active, unexpired campaigns newest-first and marks the newest as `immediate_campaign`. However, returned `variant_price` comes from the ProductVariant's current regular/special fields. `ProductDetails.currentPrice` likewise selects `variant_price.special || variant_price.regular`; it never reads campaign `offer_price`. Therefore campaign prices are presentation/configuration data unless another administrative workflow separately changes variant prices.

There is no distinct flash-sale engine. A time-limited Campaign is the closest feature, but its `offer_price` is disconnected from checkout pricing.

### 4.3 Coupon and customer-offer order

Checkout calculates:

```text
item_total          = chosen variant/product price * quantity
cart_total          = sum(item_total)
coupon_discount     = result returned by /api/coupons/validate
offer_discount      = percentage or fixed value for one applicable offer/product
discounted_subtotal = max(0, cart_total - coupon_discount - offer_discount)
shipping            = 0 for free-delivery offer, otherwise selected delivery charge
grand_total         = discounted_subtotal + shipping
```

On the single-product page, code comments say the coupon is already applied but `discountedSubtotal` subtracts only the offer discount. This makes single-product and cart checkout behavior divergent and should be tested against the props passed to `OrderForm`.

Coupons and customer offers can both be represented in the same order; no server-side stacking policy forbids it. The server does not recalculate either discount.

### 4.4 Advance-payment calculation

`POST /api/order` first uses the client-provided discounted `subtotal`, adds database shipping, and computes `grand_total`. It then loads each variant's parent Product for `payment_option`.

If any item is full or partial payment:

```text
advance = sum(full-payment item quantity * client unit_price)
        + sum(partial-payment product.partial_payment_amount * quantity)
if any full-payment item: advance += shipping
advance = min(advance, grand_total)
due = max(0, grand_total - advance)
```

If every item is `no-payment`:

- COD: advance `0`.
- `full_payment` or missing gateway option: advance `grand_total`.
- `delivery_charge_only`: advance `shipping`.
- `percentage`: `round(productSubtotal * percentage / 100) + shipping`.
- `fixed_amount`: `min(productSubtotal, fixed_amount) + shipping`.

Partial-only carts do not put shipping into advance; full-payment mixed carts do. All values are BDT. Percentage advance is rounded to an integer, coupon discount to two decimals, customer percentage offers to an integer, and other arithmetic uses JavaScript floating-point without a central money type.

### 4.5 Shipping, minimum/maximum order, and tax

DeliveryCharge stores one configured amount for inside Dhaka and one for outside Dhaka. Checkout UI has hard-coded 60/120 fallbacks in some components, while the order API requires an active database record and uses its amount. `free_delivery` is client-supplied and not tied back to an unexpired customer offer on the server.

Coupon `minimum_purchase` is implemented. There is no general minimum order amount, maximum order value, maximum per-product quantity, wholesale/bulk/tier/member/customer/region/dynamic pricing, tax, or VAT implementation. Currency is hard-coded BDT in both gateway integrations and analytics.

### 4.6 Example using actual rules

Cart: 2 full-payment units at BDT 500, 1 no-payment unit at BDT 300, BDT 100 coupon, shipping BDT 120.

```text
client discounted subtotal = 1,000 + 300 - 100 = 1,200
grand_total                = 1,200 + 120 = 1,320
fullPaymentTotal           = 2 * 500 = 1,000
advance_payment            = 1,000 + 120 = 1,120
due_amount                 = 1,320 - 1,120 = 200
```

The coupon discount is effectively borne by the due portion because full-payment totals use undiscounted item prices. The implementation has no proportional discount allocation across items.

## 5. Inventory management

### 5.1 Data model

Inventory is a single integer-like Number, `ProductVariant.stock`. There is no warehouse, bin, lot, reserved, available, incoming, allocated, safety-stock, or backorder field. There is also no inventory-transaction ledger.

Supporting records are:

- `Purchase` and `PurchaseItem`: supplier purchase and per-variant received quantity/cost.
- `StockAdjustment` and `StockAdjustmentItem`: manual increase/decrease audit documents.
- `Manufacture`: consumes input variants and adds an output variant.
- `ReturnPurchase`: supplier-return workflow.
- general ActivityLog entries generated by some stock flows.

StockAdjustmentItem is a record of manual adjustments, not a complete stock history: purchases, orders, returns, and manufacturing do not write into it.

### 5.2 Stock increase paths

| Trigger             | Implementation                                             | Atomicity                                              |
| ------------------- | ---------------------------------------------------------- | ------------------------------------------------------ |
| Create purchase     | `POST /api/admin/purchase`, `$inc purchase_unit`           | MongoDB transaction with purchase, items, supplier due |
| Edit purchase       | Reverses old units, writes new items, increments new units | Transaction                                            |
| Delete purchase     | Decrements purchased units                                 | **No transaction**                                     |
| Manual increase     | `POST /api/admin/stock-adjustment`, load/add/save          | No transaction across master/items/variants            |
| Delete adjustment   | Reverses adjustment and soft-deletes master                | No transaction                                         |
| Cancel/return order | Several routes `$inc quantity`                             | Inconsistent; sometimes transaction, sometimes none    |
| POS partial return  | `$inc return_quantity`                                     | Transaction                                            |
| Manufacture output  | Increment output variant                                   | No surrounding transaction                             |

### 5.3 Stock decrease paths

- Manual adjustment checks current stock before decrement, but concurrent requests can both pass the check because the read and save are not conditional/atomic.
- Purchase edit/delete can decrease stock without a lower-bound condition.
- Manufacture consumes inputs and explicitly allows negative values in some paths.
- Successful Steadfast single/bulk/stream submission deducts regular or underlying combo-variant stock by load/mutate/save. Comments explicitly state negative stock is allowed.
- `reduceStockForOrder()` exists in [`src/lib/services/stockService.ts`](../src/lib/services/stockService.ts), performs per-item `$inc: -quantity`, and also has no nonnegative predicate. It is not the storefront creation step.

### 5.4 Order relationship and timing

```mermaid
stateDiagram-v2
    [*] --> Pending: POST /api/order\nno stock change
    Pending --> Confirmed: admin action\nno stock change
    Confirmed --> InCourier: successful Steadfast submission\ndeduct stock
    InCourier --> Completed: delivery/completion\nno further stock change
    Pending --> Cancelled: some update paths\nmay restore despite no deduction
    Confirmed --> Cancelled: some update paths\nmay restore despite no deduction
    InCourier --> Returned: return paths\nrestore stock
```

There is no reservation. “Available stock” is exactly whatever value is currently in `ProductVariant.stock`. An order can be created for a missing, inactive, unrelated, or out-of-stock variant because creation only uses the ID to create an OrderItem and performs best-effort lookups later for payment/offers.

### 5.5 Combo stock

When a combo order is sent to Steadfast, helper functions look up `ProductCombo` entries. Each underlying explicit `variant_id`, or the included product's base variant, is decremented by the order item quantity. The combo product's own variant stock is not decremented in that path.

Manual bulk status code does not implement combo expansion and decrements the order item's variant directly. Thus stock semantics depend on the endpoint used.

### 5.6 Cancellation, returns, and rollback

The authenticated `PUT /api/orders/[id]` restores every item's full quantity when status is set to `cancelled` or `returned`. It does not check:

- whether stock was previously deducted;
- whether this status action already restored stock;
- whether only part of an item was returned;
- whether the item is a combo requiring underlying-component restoration.

The transition table even allows cancelled -> cancelled, and the switch executes whenever `order_status` is supplied, so a repeated cancellation request can increase stock repeatedly. A pending order cancelled before courier submission also increases stock even though creation never deducted it.

The bulk return-collection server action is safer in one respect: it uses `return_processed_at` as an idempotency marker and expands combo stock. POS partial returns track `return_quantity` and restore only that amount. These protections are not shared by the general order-update route.

Payment failure and cancellation endpoints do not change inventory because it was never reserved/deducted. They also do not cancel the created order or release any other resource. Failed gateway initialization leaves the order and incremented coupon/customer counters in place.

### 5.7 Concurrency and consistency

No storefront stock mutation uses a conditional operation like:

```javascript
findOneAndUpdate(
  { _id: variantId, stock: { $gte: qty } },
  { $inc: { stock: -qty } },
);
```

No reservation expiry worker exists. Steadfast helpers update variants sequentially but outside a transaction with the courier/order update. Failure cases can produce:

- courier consignment created but order not updated;
- order marked in-courier but only some variants deducted;
- stock deducted twice if a retry bypasses/loses the consignment marker;
- combo components partially deducted;
- negative stock under concurrent or oversized orders.

## 6. Cart and checkout

### 6.1 Two cart implementations

The primary storefront cart is [`useCartStore`](../src/store/cart-store.ts), persisted under `cart-storage` in browser localStorage. It stores variant ID, product ID, quantity, selected attribute IDs, and a generated session ID. It contains no server price or stock snapshot.

[`useCartWithDetails`](../src/hooks/useCartWithDetails.ts) hydrates each local item by calling an admin product endpoint, a direct variant endpoint, and optionally an attribute endpoint. It then computes totals with special-price precedence. This is N+1/N+2 network behavior and exposes reliance on admin read APIs.

MongoDB [`Cart`](../src/features/client/cart/schema/cart.schema.ts) supports `customer_id` or `session_id` and embeds item references. `/api/cart` reads/updates this model, but Zustand actions themselves only mutate local state. Integration varies by component.

### 6.2 Cart API rules

- GET chooses customer cart if the NextAuth phone resolves to a Customer; otherwise it uses query `session_id`.
- POST verifies product and variant existence independently, but does not verify that `variant.product_id === product_id`, that product is active/addable, or that quantity fits stock.
- Existing item quantity is incremented; selected attributes are not revalidated against VariantAttribute.
- PUT accepts a new quantity and removes at `<= 0`; it does not validate stock.
- DELETE removes by variant ID.
- There is no unique index enforcing one cart per customer/session and no cart expiry TTL.
- There is no guest-cart merge when a user logs in.

### 6.3 Checkout preparation

[`CheckoutContainer`](../src/features/client/checkout/components/CheckoutContainer.tsx):

1. Hydrates cart details and computes displayed price client-side.
2. Loads delivery charges and gateways.
3. Validates a coupon using item/product IDs and client prices.
4. Fetches customer offers by phone and product.
5. Calculates coupon/offer/free-delivery discounts.
6. Builds order items with variant ID, quantity, and chosen client price.
7. POSTs client subtotal, coupon values, free-delivery flag, and payment status to `/api/order`.
8. Clears the local cart after a successful response and redirects to COD success or the gateway URL.

No checkout-preparation token or server quote exists. There is no last-moment stock/price validation.

## 7. Storefront order creation

### 7.1 Request contract

`POST /api/order` in [`src/app/api/order/route.ts`](../src/app/api/order/route.ts) is unauthenticated and accepts:

```json
{
  "phone": "01700000000",
  "name": "Customer",
  "email": "optional@example.com",
  "address": "Shipping address",
  "district": "Dhaka",
  "thana": "Dhanmondi",
  "items": [
    {
      "product_variant_id": "24-char-id",
      "quantity": 2,
      "unit_price": 500
    }
  ],
  "order_status": "pending",
  "payment_method": "cod",
  "payment_status": "unpaid",
  "subtotal": 900,
  "delivery_location": "inside_dhaka",
  "coupon_id": "optional-id",
  "coupon_code": "SAVE10",
  "coupon_discount_type": "percentage",
  "coupon_discount_amount": 100,
  "coupon_amount": 10,
  "offer_discount_amount": 0,
  "free_delivery": false
}
```

The item variant string is not constrained to ObjectId format by this route's Zod schema. Unit prices and subtotal only need to be nonnegative.

### 7.2 Exact flow and writes

1. Connect MongoDB and validate the JSON body.
2. Derive client IP from proxy headers.
3. Normalize Bangladeshi phone to `+88...`; reject invalid local format.
4. Call `checkBlacklist(ip, phone)`.
5. `findOneAndUpdate(..., upsert)` Customer, overwrite name/email, and increment `total_order` **before** later rejection checks.
6. Reject manual/permanent blocks; whitelist skips limiter/fraud checks.
7. Evaluate recent order count by configured IP/device/phone maximum. On violation, mutate Customer to auto-blocked.
8. If enabled, call external courier-history fraud services. A zero-parcel result, including the helper's error fallback, can satisfy the blocking condition; the surrounding catch only helps when an exception escapes.
9. Load active PaymentGateway by client-selected type.
10. Load active DeliveryCharge by client-selected location.
11. Calculate server shipping, but accept client `free_delivery`.
12. Calculate `computedSubtotal` for display/audit, then use `payload.subtotal` whenever supplied.
13. Load variants/products only to calculate advance-payment policy. Missing records are silently skipped.
14. Mark duplicate when any order for the customer exists in the prior 24 hours. The comment says pending/12 hours, but the query has no status condition and uses 24.
15. If coupon ID and code exist, check identity, active state, expiry, global use count, and minimum purchase. Do not recheck product/category/brand applicability or recompute discount.
16. Generate a six-digit timestamp suffix invoice ID, optionally prefixed. No unique index or collision retry exists.
17. Create Order.
18. Create OrderItems concurrently from client variant/price/quantity.
19. Delete matching IncompleteOrder records.
20. Inspect purchased products and append earned offers to Customer; then copy populated earned offers to Order.
21. Increment coupon `used_count`, non-atomically relative to validation/order creation.
22. Await SMS and IVR calls despite comments calling them non-blocking. An exception can make the endpoint return failure after the order already exists.
23. Initialize SSLCommerz or bKash if advance is positive; otherwise return order ID/offers.

### 7.3 Transaction and rollback behavior

There is no session/transaction. Failures can leave partial state, including:

- `Customer.total_order` incremented for blocked/failed requests;
- Order without all OrderItems;
- Order and items created but API returns an SMS/IVR/gateway error;
- coupon count incremented without successful payment;
- customer offers granted before payment;
- failed online-payment order still pending and visible;
- incomplete-order deletion despite later response failure.

There is no idempotency key. Repeating the request creates another order; `is_duplicate` is informational only.

### 7.4 Price and stock validation gaps

The API does not compare `unit_price` with ProductVariant regular/special price, does not recompute subtotal, and does not confirm the coupon discount or customer offer. A caller can submit a lower price/subtotal, set `free_delivery: true`, or set `payment_status: paid`. Mongoose only enforces nonnegative totals and enum membership.

No stock check or mutation occurs.

## 8. Order and order-item lifecycle

### 8.1 Order schema

[`OrderSchema`](../src/features/admin/orders/schema/orderSchema.ts) contains customer/address classification, order/payment statuses, source/tag/assignment references, courier data, monetary totals, coupon/offer snapshots, gateway details, delivery/return/hold/print/COD-change audit fields, incentives, and embedded earned-offer snapshots. `items` is a virtual relation to separate `OrderItem` documents.

Payment statuses are `unpaid`, `partial`, `paid`, `refunded`. There is no standalone online payment record/history model. `OrderPayment` exists for manually recorded payments but is not used by the gateway callbacks, and the order-details GET currently returns `payments: []`.

### 8.2 Status set and transition rules

Persistable statuses are:

```text
pending, not_responding, processing, delivered, completed, in_courier,
cancelled, returned, partially_returned, confirmed, hold, pending_return,
damaged, hand_delivery, hand_delivery_completed, other, in_complete
```

There is no `packed`, `ready_to_ship`, `refund_requested`, `refund_approved`, `refund_rejected`, `failed`, or `expired` order status.

The central transition map is [`STATUS_TRANSITIONS`](../src/features/admin/order-management/orders/utils/constant.ts). It is permissive: pending/confirmed/processing/hold can jump directly to delivered, completed, returned, damaged, or hand delivery. `completed` is terminal. `delivered` allows only delivered/completed. `cancelled` can move back to pending/processing and can repeat cancelled. `partially_returned`, `damaged`, hand-delivery statuses, and `in_complete` are missing from the transition map, so handlers that use it cannot transition from those statuses.

The map deliberately does not allow normal statuses to `in_courier`; successful Steadfast submission sets that status directly.

### 8.3 Status side effects

There are multiple status-update endpoints. Their side effects are not unified.

| Event/path                                       | Side effects                                                |
| ------------------------------------------------ | ----------------------------------------------------------- |
| Storefront create                                | `pending`; SMS + IVR; no stock                              |
| Bulk confirmed                                   | Status/timestamps, confirmed SMS                            |
| Successful Steadfast                             | in-courier/courier fields, stock deduction, activity log    |
| `PUT /api/orders/[id]` delivered from in-courier | Auto-changes to completed; timestamps                       |
| `PUT /api/orders/[id]` completed                 | Marks due as paid automatically                             |
| Courier status delivered while in-courier        | Auto-completes and auto-pays due                            |
| `PUT /api/orders/[id]` cancelled                 | Restores full item stock, even if never deducted            |
| Same route returned                              | Restores full item stock                                    |
| pending_return                                   | No stock change                                             |
| Bulk status endpoint                             | SMS for many statuses; has separate stock code              |
| Return collection                                | Restores combo-aware stock once using `return_processed_at` |

No central state machine or domain service guarantees the same behavior across endpoints.

### 8.4 OrderItem lifecycle and price freezing

OrderItem stores variant reference, quantity, client-supplied unit price, computed item subtotal/grand total, item discount fields, and return fields. It does not snapshot product title, SKU, attributes, image, tax, or cost. If ProductVariant/Product is deleted or changed, historical display can break or show new metadata.

At storefront creation item discounts are always `none/0`; order-level coupon and offer amounts are only on Order. Admin item PATCH can change quantity/price/discount and recalculates order totals, but it neither checks order status nor adjusts inventory. DELETE removes the item and recalculates totals, also without inventory compensation or a transaction.

The general order PUT replaces all items inside a transaction and validates existence/current stock, but only rejects prices greater than 10x regular price; it permits arbitrary low prices. It does not reconcile old-versus-new inventory.

### 8.5 Cancellation, replacement, refund, and partial shipment

- Customer self-cancellation is not implemented in the storefront flow.
- General partial cancellation is not implemented. Admin can delete/edit an item, but this is not modeled as cancellation and has no stock/payment audit.
- Online-order partial returns/refunds are not implemented as a coherent workflow. POS returns support partial quantities.
- Replacement orders are not modeled.
- Partial shipment is not modeled; courier state is order-level.
- Refund status can be manually set under payment rules, but no SSLCommerz/bKash refund request, refund amount ledger, or gateway verification exists.

## 9. Payments

### 9.1 Gateway configuration

[`PaymentGateway`](../src/features/admin/gateway/schema/paymentGatewayModel.ts) stores type, active status, charge option, and gateway credentials in MongoDB. Credentials are plain schema strings; no application-level encryption is shown. Validation requiring SSLCommerz/bKash credentials is commented out.

### 9.2 SSLCommerz

`sslCommerzInit()` in [`src/lib/payment/sslcommerz.ts`](../src/lib/payment/sslcommerz.ts):

- generates `TXN-YYYYMMDD-<8 hex>` transaction IDs;
- sends `advance_payment` in BDT;
- sends Order ID in `value_a`;
- configures success/fail/cancel redirects and `/api/webhook/ssl` IPN;
- returns the gateway session plus local transaction ID, which is copied to Order.

The IPN handler:

1. Parses form-urlencoded body.
2. Requires `val_id`.
3. Loads active SSLCommerz credentials.
4. Calls SSLCommerz validation API.
5. Finds Order by untrusted `value_a` rather than stored transaction ID.
6. Checks VALID/VALIDATED, matching transaction ID between IPN and validation response, and matching currency.
7. Sets paid/partial/unpaid by comparing paid amount to **grand total**, not required `advance_payment`.
8. Saves paid/due amounts.

It does not verify that the validated transaction ID equals `order.transaction_id`, that `value_a` belongs to that transaction, or that the paid amount equals the expected advance. Raw response is not persisted. Duplicate IPNs overwrite rather than append a payment ledger.

The success route only redirects; it does not verify payment. Fail/cancel routes only redirect and do not update Order.

### 9.3 bKash

Order creation internally POSTs amount, Order ID, and database credentials to public `/api/payment/bkash/create`. That route accepts arbitrary gateway credentials from any caller, obtains a grant token, and embeds the token plus Order ID in the callback URL.

Callback GET/POST executes payment using `paymentID`, token, and the currently active gateway app key. On status code `0000`, it trusts returned amount, computes due against grand total, stores payment details, and sets order status to pending.

There is no check that:

- callback paymentID equals `order.payment_gateway_data.payment_id`;
- returned amount equals expected advance;
- merchant invoice belongs to the order;
- transaction ID has not already been used on another order;
- execution has not already been processed.

Cancel/failure redirects do not update the order.

### 9.4 Retry, duplicate prevention, and history

Gateway HTTP errors bubble into responses; there is no queued retry. The user can retry checkout, which creates another Order. There is no unique transaction index, idempotency key, payment-attempt collection, immutable history, reconciliation job, or webhook event table.

`OrderPayment` records manual payments (`order_id`, amount, method, note, admin), while `PaymentHistory` is supplier-payment history and unrelated to customer gateway payments.

## 10. Coupons

### 10.1 Schema and rules

[`Coupon`](../src/features/admin/coupons/schema/coupon.schema.ts) stores unique uppercase code, global maximum/used counts, percentage or amount discount, expiry/status, applicability (`all`, products, categories), exclusions by category/brand, and minimum purchase.

Create validation caps percentage at 100 and requires selected products/categories when applicable. There is no start date, per-user count, per-order/customer uniqueness, maximum discount cap, automatic coupon, stackability flag, customer segment, or usage ledger.

### 10.2 Public validation

`POST /api/coupons/validate`:

1. Normalizes code and loads populated rules.
2. Checks expiry, global usage, and active status.
3. Loads authoritative product category/brand for submitted product IDs.
4. Loads all categories and walks parent ancestry.
5. Excludes matching brands/categories.
6. Selects eligible items by all/product/category.
7. Applies minimum purchase to total cart subtotal.
8. Calculates percentage/fixed discount only on eligible subtotal, caps it, and rounds to two decimals.

Prices and quantities remain client-supplied. Invalid product IDs are converted to ObjectId without a safe guard and can cause a 500. The whole category collection is loaded on each item-based validation.

### 10.3 Checkout revalidation and race conditions

Order creation rechecks only coupon identity, code, active/expiry/global limit, and minimum purchase against the client subtotal. It does not recheck eligibility/exclusions or discount amount. `used_count` is incremented after order creation with a separate update and without a predicate like `used_count < maximum_use`. Concurrent orders can exceed the limit. Usage is consumed before online payment succeeds and is not restored on failure/cancellation.

## 11. API reference

Response shapes are inconsistent. Shared commerce handlers commonly return `{success, data, message}`, while newer order handlers return `{status, message, data}`. Mongoose/custom errors usually map to 400/401/403/404/409/500 through `handleApiError`; handwritten routes return their own variants.

This section is the commerce-focused route contract map. The repository's companion [`API-ENDPOINTS-REPORT.md`](../API-ENDPOINTS-REPORT.md) provides the wider GET-route census and frontend usage locations. For every route below, the handler at the stated path remains the authoritative request/response contract because there is no generated OpenAPI specification and several similarly named route families have diverged.

### 11.1 Core storefront endpoints

| Method and URL                                            | Auth                                 | Purpose and important request/response                                                                        |
| --------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `GET /api/products`                                       | None                                 | Product list/summary. Query page, limit, sort/order, search, status, type, category_id, brand, min/max price. |
| `GET /api/products/[slug]/campaigns`                      | None                                 | Active unexpired campaigns for a product slug; returns campaigns and immediate campaign.                      |
| `GET /api/products/variants`                              | None                                 | Variant list/search/summary; filters product/type/price/stock/sale.                                           |
| `POST /api/products/variants`                             | **None in handler**                  | Creates variants; high-risk public mutation.                                                                  |
| `GET /api/products/variants/[id]`                         | None                                 | Direct variant read.                                                                                          |
| `PUT, DELETE /api/products/variants/[id]`                 | **None in handler**                  | Update/hard-delete variant; high-risk public mutations.                                                       |
| `GET, POST /api/products/variants/[id]/attributes`        | **None in handler**                  | Read/create variant attribute mapping.                                                                        |
| `GET, PUT, DELETE /api/products/variants/attributes/[id]` | Mixed; mutations need source review  | Mapping CRUD; public namespace duplicates admin routes.                                                       |
| `GET /api/categories`                                     | None                                 | Public categories.                                                                                            |
| `GET /api/brands`                                         | None                                 | Public brands.                                                                                                |
| `GET /api/highlight-products`                             | None                                 | Curated highlight groups/products.                                                                            |
| `GET /api/campaigns/home`                                 | None                                 | Active home campaigns.                                                                                        |
| `GET, POST, PUT, DELETE /api/cart`                        | Optional session or guest session ID | MongoDB cart operations; no stock validation/merge.                                                           |
| `POST /api/coupons/validate`                              | None                                 | Coupon eligibility and discount quote.                                                                        |
| `GET /api/gateway`                                        | None                                 | Active gateway choices, optionally filtered by product payment policy.                                        |
| `GET /api/delivery-charge`                                | None                                 | Active inside/outside Dhaka charges.                                                                          |
| `GET, DELETE, POST /api/customer/offers`                  | None                                 | Lookup/consume offers by phone/product; privacy and authorization sensitive.                                  |
| `POST /api/order`                                         | None                                 | Create storefront order and initialize payment.                                                               |
| `GET /api/order/[id]`                                     | **None**                             | Returns a full order/customer aggregation by ObjectId; IDOR risk.                                             |
| `POST /api/track-order`                                   | None                                 | Search recent orders by phone or partial invoice/reference.                                                   |

Typical product errors: invalid pagination/filter (400), duplicate slug/SKU/barcode (400/409 depending wrapper), not found (404), unauthorized mutation (401 where actually checked), media/DB failure (500).

### 11.2 Payment endpoints

| Method and URL                          | Auth                          | Purpose                                                                |
| --------------------------------------- | ----------------------------- | ---------------------------------------------------------------------- |
| `POST /api/payment/bkash/create`        | None                          | Accepts amount/order ID/gateway credentials and creates bKash payment. |
| `GET, POST /api/payment/bkash/callback` | None                          | Executes bKash payment and updates Order.                              |
| `GET, POST /api/payment/success`        | None                          | SSLCommerz success redirect only.                                      |
| `POST /api/payment/fail`                | None                          | Redirect only.                                                         |
| `POST /api/payment/cancel`              | None                          | Redirect only.                                                         |
| `POST /api/webhook/ssl`                 | Gateway IPN                   | Validates SSLCommerz and updates payment totals/status.                |
| `POST, GET /api/webhook/steadfast`      | Courier webhook/public status | Courier status synchronization.                                        |

### 11.3 Admin product, promotion, and inventory endpoints

| Methods                           | URL                                              | Purpose                                                                   |
| --------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------- |
| GET, POST                         | `/api/admin/products`                            | List/summary and multipart create. GET has no explicit session check.     |
| GET, PUT, DELETE                  | `/api/admin/products/[id]`                       | Detail, update, hard delete. GET has no explicit auth.                    |
| PATCH                             | `/api/admin/products/[id]/status`                | Active/inactive with campaign guard.                                      |
| GET                               | `/api/admin/products/[id]/variants`              | Product variants; no explicit auth.                                       |
| GET                               | `/api/admin/products/[id]/combos`                | Combo members; no explicit auth.                                          |
| GET, POST                         | `/api/admin/products/variants`                   | Variant list/create.                                                      |
| GET, PUT, DELETE                  | `/api/admin/products/variants/[id]`              | Variant CRUD.                                                             |
| GET, POST                         | `/api/admin/products/variants/[id]/attributes`   | Variant mapping list/create.                                              |
| GET, PUT, DELETE                  | `/api/admin/products/variants/attributes/[id]`   | Mapping CRUD.                                                             |
| GET                               | `/api/admin/products/variants/for-combo`         | Combo selection.                                                          |
| GET, POST                         | `/api/admin/products/combos`                     | Combo relation list/create.                                               |
| POST                              | `/api/admin/products/combos/create-combo`        | Create combo Product, base variant, member rows.                          |
| GET, PUT, DELETE                  | `/api/admin/products/combos/[id]`                | Combo row CRUD.                                                           |
| POST                              | `/api/admin/products/import`                     | Spreadsheet/bulk import with on-demand category/brand/attribute creation. |
| GET, POST; GET/PATCH/DELETE by ID | `/api/admin/products/manufacture...`             | Manufacturing and stock changes.                                          |
| POST; GET/PATCH/DELETE by ID      | `/api/admin/products/return-purchase...`         | Supplier return workflow.                                                 |
| GET, POST; GET/PUT/DELETE by ID   | `/api/admin/campaigns...`                        | Campaign CRUD.                                                            |
| GET, POST; GET/PUT/DELETE by ID   | `/api/admin/coupons...`                          | Coupon CRUD.                                                              |
| POST                              | `/api/admin/coupons/validate`                    | Admin coupon validation.                                                  |
| GET, POST                         | `/api/admin/highlight-product-types`             | Highlight type CRUD root.                                                 |
| GET, POST                         | `/api/admin/highlight-products`                  | Highlight assignment CRUD root.                                           |
| GET, POST; GET/PUT/DELETE by ID   | `/api/admin/attribute`, `/attribute-item`        | Attribute/value management.                                               |
| GET, POST; GET/PUT/DELETE by ID   | `/api/admin/category`, `/brands`, `/collections` | Catalog classifications.                                                  |
| GET, POST; GET/PUT/DELETE by ID   | `/api/admin/purchase`                            | Supplier receipts and stock.                                              |
| GET, POST; GET/DELETE by ID       | `/api/admin/stock-adjustment`                    | Manual adjustment and reversal/soft delete.                               |
| GET, POST                         | `/api/admin/suppliers`                           | Supplier records.                                                         |
| GET, POST; GET/PUT/DELETE by ID   | `/api/admin/payment-history`                     | Supplier payment history, not customer gateway history.                   |

### 11.4 Admin order endpoints

| Methods                   | URL                                               | Purpose                                                          |
| ------------------------- | ------------------------------------------------- | ---------------------------------------------------------------- |
| POST, GET                 | `/api/admin/order`                                | Dashboard-created order and legacy listing.                      |
| GET, PATCH                | `/api/admin/orders/[id]`                          | Admin detail/partial update.                                     |
| GET, PUT                  | `/api/orders/[id]`                                | Authenticated detailed update path with transaction/state rules. |
| GET, POST, PUT, DELETE    | `/api/orders/[id]/notes`                          | Separate note lifecycle.                                         |
| PATCH, DELETE             | `/api/admin/orders/[id]/items/[itemId]`           | Item edit/remove and total recalculation.                        |
| POST                      | `/api/admin/orders/bulk-status-update`            | Transition-checked bulk updates and SMS.                         |
| GET                       | `/api/admin/orders/management`                    | Management list/tab counts.                                      |
| PUT                       | `/api/admin/orders/print-status`                  | Bulk print tracking.                                             |
| POST, GET                 | `/api/admin/orders/[id]/steadfast`                | Submit one confirmed order/status query.                         |
| POST                      | `/api/admin/orders/steadfast/bulk`                | Submit up to 500 confirmed orders.                               |
| POST, GET                 | `/api/admin/orders/steadfast/stream`              | In-memory async job and progress polling.                        |
| GET                       | `/api/admin/orders/[id]/tracking-history`         | Tracking history; no explicit auth in handler.                   |
| PUT                       | `/api/admin/order-management/update-order-status` | Separate legacy status workflow.                                 |
| GET, POST and bulk routes | `/api/admin/order-management/incomplete-order...` | Abandoned/incomplete order workflow.                             |
| GET, POST, PUT, DELETE    | `/api/admin/pre-orders...`                        | Pre-order CRUD and confirmation into Order.                      |
| POST                      | `/api/admin/pos-orders`                           | POS order creation.                                              |
| POST                      | `/api/admin/pos-orders/return`                    | Transactional partial/full POS returns.                          |

The repeated product/variant/order route families are not aliases around one service; they contain copied and diverging logic. Callers must use the exact path documented for the intended side effects.

## 12. Database relationships

```mermaid
erDiagram
    CATEGORY ||--o{ CATEGORY : parent_of
    CATEGORY ||--o{ PRODUCT : categorizes
    BRAND ||--o{ PRODUCT : brands
    PRODUCT ||--o{ PRODUCT_VARIANT : has
    PRODUCT ||--o{ PRODUCT_COMBO : combo_parent
    PRODUCT ||--o{ PRODUCT_COMBO : included_product
    PRODUCT_VARIANT ||--o{ VARIANT_ATTRIBUTE : described_by
    ATTRIBUTE ||--o{ ATTRIBUTE_ITEM : has
    ATTRIBUTE ||--o{ VARIANT_ATTRIBUTE : type
    ATTRIBUTE_ITEM ||--o{ VARIANT_ATTRIBUTE : value
    CAMPAIGN }o--o{ PRODUCT_VARIANT : includes
    HIGHLIGHT_PRODUCT_TYPE ||--o{ HIGHLIGHT_PRODUCT : groups
    PRODUCT ||--o{ HIGHLIGHT_PRODUCT : highlighted
    CUSTOMER ||--o{ ORDER : places
    CUSTOMER ||--o{ CART : owns
    ORDER ||--o{ ORDER_ITEM : contains
    PRODUCT_VARIANT ||--o{ ORDER_ITEM : ordered_as
    COUPON ||--o{ ORDER : used_by
    PAYMENT_GATEWAY ||--o{ ORDER : payment_method
    ORDER ||--o{ ORDER_PAYMENT : manual_payments
    SUPPLIER ||--o{ PURCHASE : supplies
    PURCHASE ||--o{ PURCHASE_ITEM : contains
    PRODUCT_VARIANT ||--o{ PURCHASE_ITEM : received_as
    STOCK_ADJUSTMENT ||--o{ STOCK_ADJUSTMENT_ITEM : contains
    PRODUCT_VARIANT ||--o{ STOCK_ADJUSTMENT_ITEM : adjusts
```

Key caveats:

- MongoDB/Mongoose references are not database-enforced foreign keys and most relations have no cascade middleware.
- Campaign-to-variant is stored as an ObjectId array, effectively N:N.
- ProductCombo is a self-referential Product junction, optionally pointing to a specific included variant.
- Collection has no relationship to Product.
- Address is embedded as strings on Customer/Order; there is no Address model.
- Inventory and warehouse are not separate entities.
- OrderItem is a separate collection despite being defined in the same file as Order.
- Order's `items` is virtual and requires populate.

### 12.1 Representative persisted records

The following are synthetic examples constrained to the actual schema shapes. ObjectIds and amounts are illustrative; omitted optional/audit fields still follow their linked schemas.

```json
{
  "Product": {
    "_id": "66aa00000000000000000001",
    "title": "Gift Box",
    "category_id": "66bb00000000000000000001",
    "brand": "66cc00000000000000000001",
    "slug": "gift-box",
    "regular_price": 1200,
    "special_price": 999,
    "type": "single",
    "status": "active",
    "payment_option": "no",
    "is_add_to_cart": true,
    "images": ["https://cdn.example/gift-box-main.webp"]
  },
  "ProductVariant": {
    "_id": "66dd00000000000000000001",
    "product_id": "66aa00000000000000000001",
    "SKU": "SKU-12345",
    "variant_type": "variant",
    "regular_price": 1200,
    "special_price": 999,
    "stock": 8,
    "image_url": ["https://cdn.example/gift-box-red.webp"]
  },
  "VariantAttribute": {
    "variant_id": "66dd00000000000000000001",
    "attribute_id": "66ee00000000000000000001",
    "attribute_item_id": "66ff00000000000000000001"
  }
}
```

```json
{
  "Order": {
    "_id": "670000000000000000000001",
    "customer": "670000000000000000000002",
    "invoice_id": "HG-123456",
    "order_status": "pending",
    "payment_status": "unpaid",
    "subtotal": 999,
    "shipping_charge": 60,
    "discount": 0,
    "grand_total": 1059,
    "advance_payment": 0,
    "due_amount": 1059
  },
  "OrderItem": {
    "order_id": "670000000000000000000001",
    "product_variant_id": "66dd00000000000000000001",
    "quantity": 1,
    "unit_price": 999,
    "subtotal": 999,
    "discount_type": "none",
    "discount_amount": 0,
    "grand_total": 999,
    "return_quantity": 0
  }
}
```

Notice that the order item contains a variant reference and monetary values, but no immutable title, SKU, selected-attribute, image, tax, or cost snapshot. That omission is a lifecycle and audit risk, not merely a documentation simplification.

## 13. Sequence diagrams

### 13.1 Product creation

```mermaid
sequenceDiagram
    actor Admin
    participant API as POST /api/admin/products
    participant Spaces
    participant Product
    participant Variant
    Admin->>API: multipart product + images
    API->>API: session + manual parse + slug check
    API->>Spaces: upload images
    API->>Product: create
    API->>API: generateUniqueSKU(base)
    API->>Variant: create base, stock=0
    API-->>Admin: 201 product
    Note over Product,Variant: No transaction/compensation
```

### 13.2 Product update

```mermaid
sequenceDiagram
    actor Admin
    participant API as PUT /api/admin/products/:id
    participant Spaces
    participant Product
    participant Base as Base Variant
    Admin->>API: multipart changes + keepExistingImages
    API->>Product: load existing
    API->>Spaces: delete removed files
    API->>Spaces: upload new files
    API->>Product: findByIdAndUpdate validators on
    API->>Base: copy images only
    API-->>Admin: updated product
```

### 13.3 Variant creation

```mermaid
sequenceDiagram
    actor Admin
    participant API as variants POST
    participant Variant
    participant Junction as VariantAttribute
    loop each expanded variant
        API->>API: random unique SKU
        API->>Variant: create variant
        loop each selected attribute
            API->>Junction: create mapping
        end
    end
    API-->>Admin: variants + counts
    Note over Variant,Junction: Partial writes possible
```

### 13.4 Add to cart

```mermaid
sequenceDiagram
    actor Customer
    participant UI
    participant Store as Zustand localStorage
    participant API as optional /api/cart
    Customer->>UI: choose variant + quantity
    UI->>Store: add IDs/quantity/attributes
    opt Component also persists server cart
        UI->>API: POST item + session_id
        API->>API: verify product and variant exist
        API-->>UI: populated cart
    end
```

### 13.5 Checkout and place order

```mermaid
sequenceDiagram
    actor Customer
    participant Checkout
    participant Coupon as /api/coupons/validate
    participant OrderAPI as POST /api/order
    participant DB
    participant Notify as SMS/IVR
    participant Gateway
    Checkout->>Coupon: items + client prices
    Coupon-->>Checkout: discount quote
    Checkout->>OrderAPI: items/prices/subtotal/discount/free_delivery
    OrderAPI->>DB: upsert customer + increment total_order
    OrderAPI->>DB: resolve gateway/shipping/product payment options
    OrderAPI->>DB: create Order
    OrderAPI->>DB: create OrderItems
    OrderAPI->>DB: increment coupon + grant offers
    OrderAPI->>Notify: await sends
    opt advance payment
        OrderAPI->>Gateway: initialize
        Gateway-->>OrderAPI: redirect URL
    end
    OrderAPI-->>Checkout: order ID or gateway response
```

### 13.6 Payment success and failure

```mermaid
sequenceDiagram
    participant Gateway
    participant Callback
    participant Validate as Gateway validation/execute
    participant Order
    Gateway->>Callback: IPN or callback
    Callback->>Validate: validate SSL / execute bKash
    Validate-->>Callback: transaction result
    Callback->>Order: overwrite status, paid, due, details
    Callback-->>Gateway: 200 or redirect
    alt failure/cancel redirect
        Gateway->>Callback: fail/cancel
        Callback-->>Gateway: UI redirect only
        Note over Callback,Order: Order remains pending/unpaid
    end
```

### 13.7 Inventory deduction

```mermaid
sequenceDiagram
    actor Admin
    participant API as Steadfast submit
    participant Courier as Steadfast
    participant Order
    participant Items as OrderItems
    participant Stock as ProductVariants
    Admin->>API: submit confirmed order
    API->>Courier: create consignment
    Courier-->>API: success + tracking
    API->>Items: load items
    loop regular or combo component
        API->>Stock: load, stock -= quantity, save
    end
    API->>Order: status=in_courier + courier fields
```

### 13.8 Cancellation

```mermaid
sequenceDiagram
    actor Admin
    participant API as PUT /api/orders/:id
    participant Order
    participant Items
    participant Stock
    Admin->>API: order_status=cancelled
    API->>Order: validate transition
    API->>Items: load all
    loop every item
        API->>Stock: $inc full quantity
    end
    API->>Order: cancelled_at + status
    Note over API,Stock: No proof of prior deduction/idempotency
```

### 13.9 Refund/return reality

```mermaid
sequenceDiagram
    actor Admin
    participant POS as POST /api/admin/pos-orders/return
    participant Item as OrderItem
    participant Stock as ProductVariant
    participant Order
    Admin->>POS: item IDs + return quantities
    POS->>Item: validate remaining returnable quantity
    POS->>Item: increment return_quantity
    POS->>Stock: increment returned quantity
    POS->>Order: recalculate totals + returned/partially_returned
    Note over POS,Order: This complete partial-return flow is POS-specific; no gateway refund occurs
```

## 14. Extracted business rules

### Products and variants

1. Product title is 2-200 characters at Mongoose level.
2. Product slug is lowercase alphanumeric/hyphen and unique.
3. Special price must be lower than regular price when truthy; zero bypasses some validators/precedence checks.
4. Partial-payment products require a positive partial amount at Mongoose save.
5. Every normal product create attempts to create a base variant with zero stock.
6. SKU is unique uppercase; barcode is unique when present.
7. Product cannot be deactivated/deleted while its campaign flag is true.
8. Direct public product list exposes whatever statuses the caller requests or omits.
9. Variant stock can become negative in courier/manufacturing paths.

### Cart and checkout

10. A cart item is unique in UI/API by variant ID, regardless of selected-attribute payload.
11. Cart quantity must be at least one in schema, but API update removes at zero or below.
12. Cart addition requires product and variant existence but not their mutual relationship or active/stock state.
13. Checkout requires name, Bangladeshi phone, address, configured location/payment, optional settings-driven district/thana/email, and terms consent in UI.
14. Client state is trusted for price and discount at order creation.

### Coupons/offers

15. Coupon code is normalized uppercase and has a global maximum-use count.
16. Percentage coupons cannot exceed 100 at admin create validation.
17. Category rules include ancestor categories.
18. Excluded brand/category wins over applicability.
19. Minimum purchase is total cart subtotal, while discount applies only to eligible subtotal.
20. Fixed coupon discount cannot exceed eligible subtotal.
21. Coupon can be combined with a customer offer because no stacking prohibition exists.
22. Customer offer is granted upon order creation, not upon payment/delivery.
23. Offer validity becomes `created_at + validity hours`; no validity means no expiry.

### Orders, payment, and inventory

24. Phone is normalized to `+88` plus a Bangladeshi `01[3-9]` number.
25. Manual/permanent blacklist blocks; whitelisted customers bypass limiter and courier-history checks.
26. Duplicate order marking is any customer order in the previous 24 hours; it does not prevent creation.
27. Product payment policy overrides gateway charge policy if any item is partial/full payment.
28. Shipping is advanced only when a cart contains a full-payment item; partial-only carts leave shipping due.
29. Stock is deducted after successful Steadfast consignment, not at checkout.
30. Only confirmed orders can be sent to Steadfast; a stored consignment ID prevents ordinary repeat submission.
31. Completing an order auto-collects its due amount in the admin update path.
32. Refunded cannot be set from unpaid in the authenticated general update path.
33. Completed is terminal according to the transition table.
34. General item updates are disallowed for completed/delivered/returned in the full order PUT, but the separate item PATCH has no status guard.
35. POS return quantity cannot exceed quantity minus prior returns.

## 15. Architecture and security review

### 15.1 Strengths

- Clear Mongoose separation between products, variants, attributes, orders, and purchase/adjustment records.
- Variant-level SKU/barcode uniqueness and useful catalog indexes.
- Purchase create/edit uses MongoDB transactions and records supplier/item relationships.
- Campaign, highlight, coupon, product-payment, courier, SMS, IVR, and fraud features are configurable rather than entirely hard-coded.
- Order data snapshots monetary values and provides extensive operational timestamps/audit fields.
- Steadfast submission checks confirmed status and consignment presence before normal submission.
- POS partial returns validate cumulative quantities and run in a transaction.

### 15.2 High-impact findings

| Finding                                     | Evidence/risk                                                                                                  | Recommendation                                                                                               |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Client-authoritative order prices/discounts | `/api/order` accepts `unit_price`, `subtotal`, coupon amounts, offer amount, `free_delivery`, `payment_status` | Build a server quote service; accept IDs/qty/codes only and recompute all money                              |
| No order-time stock validation/reservation  | Order creation never conditionally checks/decrements stock                                                     | Transactional reservation with expiry and unique stock movements                                             |
| Stock inflation on cancel/return            | General update restores without prior-deduction/idempotency check                                              | StockMovement ledger + per-order allocation state; make compensation conditional/idempotent                  |
| Negative/racy courier deductions            | load-mutate-save and comments allow negative stock                                                             | Atomic `$inc` with `$gte`, transaction with order transition, combo batch validation                         |
| Unauthenticated variant mutations           | Public `/api/products/variants` PUT/DELETE/POST handlers do not call imported auth                             | Remove public mutations; enforce session, role, permission, CSRF policy                                      |
| Full order IDOR                             | `GET /api/order/[id]` returns order/customer by guessable/leaked ObjectId                                      | Require customer ownership or signed opaque lookup token; minimize fields                                    |
| Public bKash credential relay               | Create endpoint accepts gateway credentials; token placed in callback URL                                      | Load credentials server-side only; never expose token in URL; bind signed state to order/payment attempt     |
| Weak webhook/payment binding                | SSL uses `value_a`; bKash does not bind payment ID/amount/order                                                | PaymentAttempt model, unique transaction IDs, expected amount/currency checks, replay-safe webhook event IDs |
| Non-transactional order creation            | Many permanent writes and external effects can partially succeed                                               | MongoDB transaction for customer/order/items/coupon/reservation; outbox for SMS/IVR/payment init             |
| Coupon race/client tampering                | Applicability not rechecked; use count check/increment separate                                                | Recompute server-side and conditional atomic increment/usage record                                          |

### 15.3 Medium-impact findings

| Finding                                                             | Impact                                                          | Recommendation                                                       |
| ------------------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------- |
| Multiple divergent order/status APIs                                | Same transition has different stock/payment/SMS effects         | One OrderService/state machine and one command endpoint              |
| Hard delete breaks history                                          | Product deletion deletes variants referenced by OrderItems      | Soft delete/archive; snapshot product/SKU/attributes on OrderItem    |
| No payment/refund ledger                                            | Cannot reconcile attempts, retries, duplicates, partial refunds | Immutable Payment/Refund/Event collections                           |
| No cart merge or TTL                                                | Guest experience/data growth                                    | Merge transaction on authentication; TTL/updated cleanup             |
| Campaign offer price disconnected                                   | Admin expects price but storefront ignores it                   | Define authoritative campaign price precedence and server evaluation |
| Status transition map incomplete                                    | Several persisted statuses cannot transition                    | Exhaustive typed state machine with tests                            |
| Notifications run in request                                        | Slow/failing SMS/IVR can make a committed order look failed     | Transactional outbox and async workers                               |
| Product create/update non-transactional with storage                | Orphans or broken media references                              | Staged uploads and compensation; transaction product+base variant    |
| Admin GETs and customer offer endpoints lack explicit authorization | Data exposure                                                   | Route-level auth/permission audit with deny-by-default middleware    |
| Invoice IDs collision-prone                                         | Six timestamp digits and no unique index                        | Unique sequence/ULID plus database unique constraint                 |
| Order index on nonexistent `phone`                                  | Wasted index; phone queries use Customer ref                    | Remove it; index `customer, createdAt`; update index script          |

### 15.4 Lower-impact/performance findings

- Regex search does not use the text index and regex input is not escaped.
- Public products filters on product price but displays a selected variant price afterward.
- Arbitrary sort field is accepted.
- Skip/limit degrades on deep pages; cursor pagination would scale better.
- Variant list performs a query per variant for attributes; campaign endpoint also has nested N+1 queries.
- Coupon validation loads every category each time.
- RelatedProducts first downloads categories through an admin endpoint, then products.
- `useCartWithDetails` makes multiple requests per cart item.
- Duplicate standalone/admin public route trees create drift.
- The Campaign pre-hook is named/commented as pre-save but runs only `findOneAndUpdate`, and catches most synchronization errors.
- Category and AttributeItem rely on `unique: true` field declarations; index lifecycle should be verified in production.
- `ProductModel` deletes an already-compiled model on import, unlike the other schemas, increasing hot-reload/model consistency risk.
- Logs include large payloads, customer identifiers, gateway responses, and debugging noise.
- In-memory Steadfast stream job state is not durable or multi-instance safe.

### 15.5 Missing indexes and integrity constraints

Recommended after measuring real queries:

```text
Product:        {status, category_id, created_at}, {status, brand, created_at}
ProductVariant: {product_id, variant_type, created_at}
VariantAttr:    unique {variant_id, attribute_id} if one value/type is intended
Cart:           unique sparse {customer_id}; unique sparse {session_id}; TTL/cleanup strategy
Order:          {customer, createdAt}, unique sparse {invoice_id}, unique sparse {transaction_id}
OrderItem:      {order_id, product_variant_id}
CouponUsage:    unique {coupon_id, order_id} and optionally {coupon_id, customer_id}
PurchaseItem:   {purchase_id}, {product_variant_id}
StockMovement:  {variant_id, createdAt}, unique {source_type, source_id, variant_id, operation}
```

Do not add the existing `{phone, createdAt}` Order index because Order has no phone field.

## 16. Implementation roadmap

### High priority

1. Close unauthenticated mutation/IDOR/payment-binding vulnerabilities.
2. Introduce a server-authoritative quote calculation shared by cart, checkout, admin order, POS, coupons, campaigns, and gateway expected amounts.
3. Add InventoryReservation and immutable StockMovement with conditional atomic stock allocation.
4. Consolidate all order transitions behind a tested state machine and idempotent side-effect handlers.
5. Add PaymentAttempt, PaymentEvent, and Refund entities with unique gateway identifiers and amount/order binding.

### Medium priority

6. Make order/customer/item/coupon/reservation writes transactional and publish notifications through an outbox.
7. Snapshot product title/SKU/attributes/image/cost/tax fields on OrderItem.
8. Replace destructive product deletion with archive/soft delete and explicit referential checks.
9. Reconcile campaign pricing and define discount stacking/priority in one service.
10. Merge guest/auth carts and remove or clearly separate duplicate local/server cart behavior.

### Low priority

11. Replace N+1 reads with aggregation/batched endpoints and add measured compound indexes.
12. Add cursor pagination, escaped/text search, cache policy, and durable background jobs.
13. Normalize API response/error contracts and remove duplicated public/admin implementations.
14. Add monitoring for negative stock, orphan references, duplicate payments, coupon overuse, and stuck unpaid orders.

---

## 17. Multi-channel compatibility decision

The existing `Order` and `OrderItem` collections should remain the canonical order store for WooCommerce and later channels. They are reusable, but they do **not** accept external orders safely without changes:

- `Order.customer` is mandatory while a WooCommerce guest order may not contain a usable phone number for the current unique/required Customer model.
- `OrderItem.product_variant_id` is mandatory while an imported WooCommerce line may not yet map to an internal variant.
- Order has no connected-store identity, Woo-specific `woo_status`, or unique external-order constraint.
- OrderItem does not retain enough external product, price, tax, and attribute snapshots.
- The current status endpoints have divergent, non-idempotent stock and notification effects, so webhook handlers must not call them directly.
- Product/order imports must not run inline in a webhook request. BullMQ on Redis supplies the durable execution pipeline, with a separate worker and MongoDB outbox/audit records covering the Redis publication gap.

The chosen design is therefore one enhanced canonical Order model, not a `WooCommerceOrder` table. WooCommerce payloads are normalized into that model, while external catalog mirrors, connection credentials, webhook deliveries, and synchronization jobs remain separate integration records. The detailed WooCommerce-first design is in [`MULTI_CHANNEL_COMMERCE_INTEGRATION_PLAN.md`](./MULTI_CHANNEL_COMMERCE_INTEGRATION_PLAN.md).

Store and catalog availability are explicit integration controls. An inactive connected store still receives product webhooks and can run catalog reconciliation, but all order-related events are durably acknowledged and ignored. A new Woo order is imported only when every referenced mirrored product exists, is not archived, and is locally active. Disabling a product never removes it or stops its synchronization, and does not break or halt updates to orders already accepted into the canonical order table.

### 17.1 Redis and queue boundary

```text
Woo callback/webhook/admin API
        |
        | transaction: domain/event + pending IntegrationJob
        v
      MongoDB  <-------------------------------+
        |                                      |
        | publish record ID                    | worker loads authoritative data
        v                                      |
 BullMQ queue on Redis ---> Integration worker-+
        |
        +-- retries, backoff, priority, delayed and stalled recovery

API read ---> ioredis cache ---> hit
    |              |
    +--------------+-- miss/failure ---> MongoDB
```

Redis is infrastructure, not a system of record. BullMQ jobs carry Mongo identifiers rather than credentials or webhook bodies. `IntegrationJob` remains in MongoDB as a transactional outbox and operator-visible audit record, but MongoDB does not claim or execute jobs. Queue delivery is at least once, so connector handlers must stay idempotent.

ioredis provides cache-aside storage with bounded TTLs and mutation-driven invalidation. Cache failure must degrade to MongoDB reads. Decrypted secrets, raw webhook payloads, canonical orders, mappings, and sync checkpoints are never cache-authoritative.

---

## Source index

Primary files traced for this document:

- Products and variants: [`product.schema.ts`](../src/features/admin/products/schema/product.schema.ts), [`productVariant.schema.ts`](../src/features/admin/products/schema/productVariant.schema.ts), [`variantAttribute.schema.ts`](../src/features/admin/products/schema/variantAttribute.schema.ts), [`productCombo.schema.ts`](../src/features/admin/products/schema/productCombo.schema.ts)
- Product APIs: [`admin products route`](../src/app/api/admin/products/route.ts), [`product detail mutation route`](../src/app/api/admin/products/[id]/route.ts), [`public products route`](../src/app/api/products/route.ts), [`variant routes`](../src/app/api/products/variants/route.ts)
- Cart/checkout: [`cart store`](../src/store/cart-store.ts), [`cart API`](../src/app/api/cart/route.ts), [`checkout container`](../src/features/client/checkout/components/CheckoutContainer.tsx), [`OrderForm`](../src/features/client/product/components/OrderForm.tsx)
- Orders: [`order schema`](../src/features/admin/orders/schema/orderSchema.ts), [`storefront create`](../src/app/api/order/route.ts), [`authenticated update`](../src/app/api/orders/[id]/route.ts), [`status transitions`](../src/features/admin/order-management/orders/utils/constant.ts)
- Inventory: [`stock service`](../src/lib/services/stockService.ts), [`stock adjustment API`](../src/app/api/admin/stock-adjustment/route.ts), [`purchase API`](../src/app/api/admin/purchase/route.ts), [`Steadfast order API`](../src/app/api/admin/orders/[id]/steadfast/route.ts)
- Payments/coupons: [`SSLCommerz`](../src/lib/payment/sslcommerz.ts), [`SSL IPN`](../src/app/api/webhook/ssl/route.ts), [`bKash callback`](../src/app/api/payment/bkash/callback/route.ts), [`coupon validation`](../src/app/api/coupons/validate/route.ts)
