# Custom Order Status System — Integration Plan

**Version:** 1.0 (Plan — awaiting approval)
**Date:** September 1, 2026
**Status:** 📋 Proposed — not yet implemented

---

## Table of Contents
1. [Goal](#1-goal)
2. [How the Current System Works](#2-how-the-current-system-works)
3. [Key Design Decisions](#3-key-design-decisions)
4. [Proposed Architecture](#4-proposed-architecture)
5. [Where the "Create Status" Option Will Live (UI)](#5-where-the-create-status-option-will-live-ui)
6. [Database Design](#6-database-design)
7. [API Design](#7-api-design)
8. [The OrderStatusRegistry (Single Source of Truth)](#8-the-orderstatusregistry-single-source-of-truth)
9. [Hierarchy / Transition Rules for Custom Statuses](#9-hierarchy--transition-rules-for-custom-statuses)
10. [Business Logic Mapping (acts_as)](#10-business-logic-mapping-acts_as)
11. [Integration Points — Every File That Must Change](#11-integration-points--every-file-that-must-change)
12. [Permissions](#12-permissions)
13. [Implementation Phases](#13-implementation-phases)
14. [Edge Cases & Safety Rules](#14-edge-cases--safety-rules)
15. [Testing Checklist](#15-testing-checklist)
16. [What Is Explicitly Out of Scope](#16-what-is-explicitly-out-of-scope)

---

## 1. Goal

Allow the client to **create their own order statuses** (e.g., "Waiting for Pickup", "Sent to Warehouse") from the admin panel. A custom status must behave exactly like the built-in ones:

- It appears in the **order status tab buttons** (with live counts)
- It appears in the **status filter dropdown**
- It appears in the **"Update Status" dropdown** (single + bulk) according to the same hierarchy rules
- It renders with its **own label, color, and icon** on order lists, order details, and dashboards
- It respects the **transition hierarchy** (e.g., a status created as "after cancelled" can never move to "delivered")
- It can be **activated/deactivated** without breaking historical orders

---

## 2. How the Current System Works

Understanding the current architecture is essential, because the status system is currently **hardcoded in ~5 places**, and that is exactly what blocks custom statuses today.

### 2.1 Status enum (the data layer)
[`src/features/admin/orders/schema/orderSchema.ts:90-113`](../src/features/admin/orders/schema/orderSchema.ts)
— `order_status` is a **static Mongoose enum** of 17 values. A custom status value would be rejected by Mongoose validation. **This must be relaxed.**

### 2.2 Transition maps (the hierarchy) — duplicated 4×
The same hierarchy concept exists as four independent, slightly divergent copies:

| Copy | Location | Used by |
|---|---|---|
| `STATUS_TRANSITIONS` | [`src/features/admin/order-management/orders/utils/constant.ts:190`](../src/features/admin/order-management/orders/utils/constant.ts) | Bulk status update API, IVR webhook, IVR process-responses, order table bulk modal |
| `STATUS_TRANSITIONS` | [`src/app/api/admin/order-management/update-order-status/route.ts:31`](../src/app/api/admin/order-management/update-order-status/route.ts) | Single-order status update API (server-side validation) |
| `getAllowedStatusTransitions()` | [`src/features/admin/order-details/services/orderUpdateService.ts:513`](../src/features/admin/order-details/services/orderUpdateService.ts) | Order details page sidebar dropdown (client-side) |
| `getNextPossibleStatuses()` | [`src/utils/orderStatusFormatter.ts:341`](../src/utils/orderStatusFormatter.ts) | Utility formatters / demo components |

> ⚠️ These copies have already drifted from each other (e.g., the constant.ts copy doesn't include `not_responding` for several statuses that the API copy does). Custom statuses make this duplication untenable — a custom status can't exist in 4 static objects.

### 2.3 Status label lists (the display layer) — duplicated 3×
| List | Location | Used by |
|---|---|---|
| `allStatus` | [`order-management/orders/utils/constant.ts:1`](../src/features/admin/order-management/orders/utils/constant.ts) | Filter dropdown in `FilterComponent` |
| `orderStatus` (map) | [`order-management/orders/utils/constant.ts:167`](../src/features/admin/order-management/orders/utils/constant.ts) | Status tab buttons, table status column, bulk-change modal |
| `ORDER_STATUSES` | [`src/features/admin/orders/constants/order-constants.ts:70`](../src/features/admin/orders/constants/order-constants.ts) | Order details sidebar status dropdown |
| `STATUS_CONFIG` | [`src/utils/orderStatusFormatter.ts:42`](../src/utils/orderStatusFormatter.ts) | Badge colors/icons/labels everywhere (already falls back to "other" styling for unknown values) |

### 2.4 Business logic tied to specific statuses
[`update-order-status/route.ts`](../src/app/api/admin/order-management/update-order-status/route.ts) contains `if (status === "completed")`, `if (status === "in_courier")`, `if (status === "returned")` etc. blocks: auto-pay due, stock reduce/restore, follow-up creation, SMS sending, customer completed-order counters. **Custom statuses must NOT silently trigger or skip these** — see §10.

### 2.5 Other consumers
- **Status tab counts** — [`OrderStatusButtons.tsx`](../src/features/admin/order-management/orders/components/OrderStatusButtons.tsx) builds tabs from the `orderStatus` map + `orderStatusCount` aggregation (group by `order_status`).
- **IVR auto confirm/cancel** — [`echoreach-ivr webhook`](../src/app/api/webhooks/echoreach-ivr/route.ts) and [`process-responses`](../src/app/api/admin/ivr/process-responses/route.ts) validate transitions before auto-setting `confirmed`/`cancelled`.
- **Bulk status update** — [`bulk-status-update/route.ts`](../src/app/api/admin/orders/bulk-status-update/route.ts).
- **Customer tracking** — [`/api/track-order`](../src/app/api/track-order/route.ts) returns `order_status` raw.
- **Per-status permissions** — [`OrderSummarySidebar.tsx:174`](../src/features/admin/order-details/components/OrderSummarySidebar.tsx) `requiredPermissionForStatus()` switch; already has a **default fallback** (`ORDER.SINGLE_UPDATE_STATUS`) — custom statuses can ride on this.
- **Status history display** — [`OrderPreviousStatus.tsx`](../src/features/admin/order-management/orders/components/OrderPreviousStatus.tsx) has its own `orderStatusesInOrder` list.

---

## 3. Key Design Decisions

| # | Decision | Choice | Why |
|---|---|---|---|
| D1 | Where do built-in statuses live? | **Stay in code.** Only *custom* statuses go to DB. The registry merges both. | Seeding built-ins into DB creates dual-source-of-truth drift and migration risk. Code remains the guarantee that core flows (stock, courier, COD) never break. |
| D2 | How is a custom status stored on an order? | `order_status` stays a **String**; enum is relaxed; value = the custom status **slug** (e.g. `waiting_for_pickup`). | Converting to an ObjectId ref would touch every query, filter, aggregation, report and index in the system — far too risky for the value gained. |
| D3 | How do custom statuses participate in business logic (stock/SMS/auto-pay)? | Every custom status has an **`acts_as`** base behavior. Business logic keys off `acts_as`, not the raw slug. | "Work like other statuses" means the client can create e.g. "Out for Delivery (Own Rider)" that behaves like `in_courier`, or "Refund Processing" that behaves like `returned`. |
| D4 | How is the hierarchy defined for custom statuses? | Admin configures **`available_from`** (which statuses can move INTO it) and **`transitions_to`** (which statuses it can move to) with smart defaults. | Full client control of the hierarchy without letting anyone break the built-in core matrix. Details in §9. |
| D5 | Can admins edit built-in status transitions? | **No** (v1). Built-in matrix stays code-owned and read-only in UI. | Prevents accidentally breaking in_courier stock logic / Steadfast automation (recent commits show how sensitive this area is). |
| D6 | Deletion of custom statuses? | **Soft only** (deactivate). Hard delete allowed only when **0 orders** use it. | Historical orders must keep rendering correctly. |

---

## 4. Proposed Architecture

```
                    ┌─────────────────────────────────────────┐
                    │      ORDER STATUS REGISTRY (new)         │
                    │  merge(built-in constants, DB customs)   │
                    │  + effective transition map              │
                    │  + label/color/icon resolution           │
                    └───────────────┬─────────────────────────┘
                                    │
        ┌───────────────────────────┼────────────────────────────┐
        │                           │                            │
   SERVER consumers           CLIENT consumers                UI admin
   update-order-status   OrderStatusButtons / Filter /    Settings →
   bulk-status-update    table cells / sidebar dropdown   Order Statuses
   IVR routes            track-order display              CRUD page
   aggregations/counts   orderUpdateService               (create dialog)
```

**Core principle:** every consumer asks the registry instead of reading a static constant. Built-in statuses keep working identically; custom statuses are injected as first-class citizens with their own transitions and styles.

---

## 5. Where the "Create Status" Option Will Live (UI)

### Location: **Settings → General → "Order Settings" tab → new "Order Statuses" card**

This is where the client already manages sibling configuration entities — Customer Tags, Order Sources, Order Tags, and Cancel Reasons ([`OrderSettings.tsx`](../src/features/admin/OrderSettings/components/OrderSettings.tsx) → [`GenericSection.tsx`](../src/features/admin/OrderSettings/components/GenericSection.tsx)). Putting status management in the same tab matches the established mental model ("things that configure orders live here").

```
Admin Panel
└── Settings (/admin/settings/general)
    └── Tab: "Order Settings"  (ShoppingCart icon)
        ├── Customer Tags
        ├── Order Sources
        ├── Order Tags
        ├── Cancel Reasons
        └── ⭐ Order Statuses   ← NEW (list + "Add Status" button)
```

### The management card (richer than GenericSection)
The plain `GenericSection` (comma-separated add + badge toggle) is not enough for statuses, so we build a dedicated section component `OrderStatusSection` in the same visual language:

- **List view:** table/cards of custom statuses showing color dot + label, slug, `acts_as` badge, sort order, active toggle, edit, delete (guarded).
- **"Add Status" / Edit dialog** with fields:
  - **Status Name** (display label, e.g. `Waiting for Pickup`) — required, unique
  - **Slug** — auto-generated from name (read-only after create; it's what's stored on orders)
  - **Color** — preset palette swatches (matches existing status colors) → derives bg/text automatically
  - **Icon** — optional emoji picker
  - **Behaves Like (`acts_as`)** — select: Pending / Processing / In Courier / Delivered / Completed / Cancelled / Returned / Hold / Other
  - **Available From** — multi-select of all statuses ("which current statuses can move to this status")
  - **Can Move To** — multi-select ("which statuses this status can move to"), pre-filled from `acts_as` defaults
  - **Sort Order** — number, controls position in tab buttons & dropdowns
  - **Active** — toggle
- **System statuses** (built-ins) are shown in a collapsed/read-only "Built-in Statuses" reference list so the client understands the full picture, with transitions displayed but not editable.

### Page registration
- Route: rendered inside existing `/admin/settings/general` page — **no new route needed**.
- Menu: none (lives under Settings). 
- New permission: `SETTINGS.ORDER_STATUS` (falls back to `SETTINGS.GENERAL` for masteradmin/superadmin), see §12.

---

## 6. Database Design

### New model: `OrderStatus` (custom statuses only)

File: `src/features/admin/generalSettings/orderStatus/schema/orderStatusSchema.ts`
(follows the `cancelReason` feature layout: `schema/`, `types/`, `validation/`)

```typescript
{
  name:          String,  // required, unique, maxlength 50 — display label
  slug:          String,  // required, unique, maxlength 50, lowercase snake_case — stored on orders
  color:         String,  // hex, e.g. "#6366F1" — bg/text derived
  icon:          String,  // optional emoji, e.g. "🚚"
  acts_as:       String,  // enum: "pending" | "processing" | "in_courier" | "delivered" |
                          //       "completed" | "cancelled" | "returned" | "hold" | "other"
  available_from:[String], // status slugs (built-in or custom) allowed to transition INTO this
  transitions_to:[String], // status slugs allowed to receive transitions FROM this
  sort_order:    Number,  // default 100 (custom statuses sort after built-ins unless changed)
  is_active:     Boolean, // default true
  is_system:     Boolean, // always false on customs (future-proofing)
  usage_count:   Number,  // maintained on status assignment — powers delete guard
},
{ timestamps: true }
// Indexes: { slug: 1 } unique, { is_active: 1, sort_order: 1 }
```

Register in [`src/database/models.ts`](../src/database/models.ts).

### Change to `Order` schema

[`src/features/admin/orders/schema/orderSchema.ts`](../src/features/admin/orders/schema/orderSchema.ts):

```typescript
order_status: {
  type: String,
  required: true,
  index: true,
  // enum: [...]  ← REMOVED (replaced by registry validation, see below)
  validate: {
    validator: validateOrderStatus,   // built-in list ∪ active custom slugs (cached)
    message: "Invalid order status",
  },
}
```

A shared validator (`src/features/admin/generalSettings/orderStatus/lib/validateOrderStatus.ts`) checks against the registry's known slugs. The registry cache makes this cheap. Mongoose `validate` runs on save, so every existing write path stays protected — custom statuses pass, typos fail.

> No change to the **index strategy**: `{ order_status: 1, createdAt: -1 }` etc. keep working because the field is still a string.

---

## 7. API Design

Following the standard feature pattern (routes under `src/app/api/admin/order-statuses/`, guarded with `checkServerPermission`):

| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET` | `/api/admin/order-statuses` | List all custom statuses (+ `usage_count`) | `SETTINGS.ORDER_STATUS` |
| `POST` | `/api/admin/order-statuses` | Create custom status | `SETTINGS.ORDER_STATUS` |
| `PUT` | `/api/admin/order-statuses/[id]` | Update (name, color, icon, acts_as, transitions, sort, active) | `SETTINGS.ORDER_STATUS` |
| `DELETE` | `/api/admin/order-statuses/[id]` | Hard delete — **rejected with 409 if `usage_count > 0`** (client should deactivate instead) | `SETTINGS.ORDER_STATUS` |
| `GET` | `/api/admin/order-statuses/usage?id=` | Count orders currently on this status (used by UI confirm dialogs) | `SETTINGS.ORDER_STATUS` |

**Shared read endpoint for consumers** (no settings permission — every admin needs status labels):

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/admin/order-statuses/active` | All **active** statuses (built-in merged + custom) with label/color/icon/acts_as/transitions. Cached 60s server-side + revalidated on any CRUD write. |

**Rules enforced server-side on create/update:**
- Unique `name` and `slug` (slug auto-generated, collision-proofed with suffix).
- `slug` immutable after create.
- `slug` must not collide with a built-in status slug.
- `acts_as` required.
- `available_from` / `transitions_to` validated to contain only known slugs (built-in ∪ custom).
- Deactivation is always allowed; reactivation restores everything.
- **Cache invalidation:** any write revalidates the registry cache (in-memory tag + the `/active` response).

---

## 8. The OrderStatusRegistry (Single Source of Truth)

This is the heart of the plan. **One module, two thin entry points** (server & client), replacing all 4 transition-map copies and 3 label-list copies.

### Server: `src/features/admin/generalSettings/orderStatus/lib/orderStatusRegistry.ts`

```typescript
// All functions accept a merged snapshot; loaders handle caching.

getOrderStatusSnapshot()
// → { statuses: [{ slug, label, color, icon, actsAs, isCustom, sortOrder, isActive }],
//     transitions: Record<slug, slug[]> }   // built-in matrix ∪ custom rules

resolveStatus(slug)            // → config | falls back to "other" styling for inactive/unknown
getEffectiveTransitions(slug)  // → allowed next statuses (used by ALL server-side validation)
assertTransitionAllowed(from, to) // throws BadRequestError — used by update APIs
getActsAs(slug)                // → business-logic category
```

- Built-in statuses + matrix come from a **new single constant** `BUILTIN_ORDER_STATUSES` / `BUILTIN_STATUS_TRANSITIONS` in `src/features/admin/orders/constants/order-constants.ts` (moved there from the duplicated locations; the old `constant.ts` re-exports it so existing imports don't break during migration).
- Custom statuses loaded from `OrderStatusModel` with a **60-second in-memory TTL cache**, force-invalidated on any CRUD write. This keeps the hot path (order list aggregation, IVR webhook) fast without DB hits.

### Client: `src/hooks/useOrderStatuses.ts` + Zustand cache

```typescript
const { statuses, transitions, resolve, allowedNext } = useOrderStatuses();
// statuses:     merged list for dropdowns/tabs (label, color, icon, actsAs, isCustom)
// resolve(s):   label/color/icon lookup with graceful "unknown status" fallback
// allowedNext(current): filtered transition list for the Update-Status dropdowns
```

- Fetches `/api/admin/order-statuses/active` once, stores in a small Zustand store (`src/store/order-status-store.ts`), revalidates on focus after mutations.
- Every component that currently imports `allStatus`, `orderStatus`, `ORDER_STATUSES`, `STATUS_CONFIG`, or a transitions map switches to this hook.

### Graceful degradation (important)
For any order whose status slug is unknown/inactive (e.g., status was deactivated after orders exist):
- Label renders as the prettified slug (`waiting_for_pickup` → "Waiting For Pickup") with neutral gray badge.
- Its dropdown shows **"Restore to…" = the `acts_as` category's sensible exits** (e.g., cancelled-status behaves like cancelled: can go back to pending/processing) so orders never get stuck.
- Customer-facing tracking shows the prettified label — never a blank.

---

## 9. Hierarchy / Transition Rules for Custom Statuses

### 9.1 The two directional controls

When the client creates "Waiting for Pickup", the hierarchy is defined by:

- **`available_from`** — controls *inbound* edges: "from which statuses can an order enter this status?"
  *e.g., [pending, confirmed, processing]*
- **`transitions_to`** — controls *outbound* edges: "from this status, where can the order go?"
  *e.g., [in_courier, cancelled, hold] — and any other custom statuses they've created*

### 9.2 Smart defaults (so the client doesn't have to think)

| acts_as | default `available_from` | default `transitions_to` |
|---|---|---|
| pending-like | pending, confirmed, hold, cancelled, other | (transitions of `pending`) |
| processing-like | pending, confirmed, processing, hold, other | (transitions of `processing`) |
| in_courier-like | confirmed, processing | delivered, completed, pending_return, returned, damaged, hold |
| delivered-like | in_courier, hand_delivery, processing | completed |
| completed-like | delivered, hand_delivery, processing | — (terminal) |
| cancelled-like | pending, confirmed, processing, hold, not_responding | pending, processing |
| returned-like | in_courier, delivered, pending_return | completed, damaged |
| hold-like | pending, confirmed, processing, other | (transitions of `hold`) |

Defaults are editable in the dialog. The UI shows these as **pre-checked multi-selects** — the client only adjusts when they want something special.

### 9.3 How the effective transition map is computed

```
effectiveTransitions = BUILTIN_STATUS_TRANSITIONS          // code-owned, read-only
                     ∪ { custom.slug → custom.transitions_to }        // outbound
                     ∪ { s → custom.slug  for every s in custom.available_from }  // inbound
```

- **Protected rules:** the built-in matrix is never weakened — a custom status can only *add* edges. E.g., the client cannot make `completed` transition to something new; that's what keeps Steadfast auto-completion, stock logic and financials safe.
- **Chaining:** custom statuses can reference other custom statuses in both directions (e.g., "Waiting for Pickup" → "Packed" → "In Courier"). The registry builds the map in one pass over all active custom statuses, so ordering doesn't matter.
- **Validation on both ends:** the server (`assertTransitionAllowed`) and the client dropdowns (`allowedNext`) read the **same** effective map — no more drift between what the UI offers and what the API accepts.
- **IVR & bulk updates** automatically respect custom statuses because they switch to the registry too (§11).

### 9.4 Worked example

Client creates **"Waiting for Pickup"** (acts_as: processing-like, color: indigo, icon: 🕒)
with available_from `[pending, confirmed]`, transitions_to `[in_courier, cancelled, hold]`.

Resulting hierarchy changes:
- From `pending` ▸ can now also go to `waiting_for_pickup` ✅
- From `confirmed` ▸ can now also go to `waiting_for_pickup` ✅
- From `delivered` ▸ **cannot** go to `waiting_for_pickup` (not in available_from) ❌
- From `waiting_for_pickup` ▸ can only go to `in_courier`, `cancelled`, `hold` ✅
- Stock is **not** reduced (acts_as ≠ in_courier), no auto-SMS unless configured, counts as an "open" order in reports (acts_as = processing-like).

---

## 10. Business Logic Mapping (acts_as)

All `if (status === "…")` blocks in [`update-order-status/route.ts`](../src/app/api/admin/order-management/update-order-status/route.ts) are refactored to ask the registry for the behavior category first:

```typescript
const actsAs = getActsAs(status);            // "completed" for a custom "Done – Verified"
if (actsAs === "completed") { /* auto-pay due, completed_at, follow-up, SMS */ }
if (actsAs === "in_courier") { /* reduce stock, courier_submitted_at */ }
if (actsAs === "returned")   { /* restore stock, return_processed_* */ }
if (actsAs === "cancelled")  { /* cancelled_at, cancel reason */ }
if (actsAs === "delivered")  { /* delivered_at, follow-up, SMS, customer counter */ }
```

| Behavior | Trigger category (acts_as) |
|---|---|
| Auto-pay due amount + `completed_at` + completed SMS + follow-up creation | `completed` |
| Reduce stock + `courier_submitted_at` | `in_courier` ⚠️ *see note* |
| Restore stock + `return_processed_at/by` + returned SMS | `returned` |
| `cancelled_at`, cancel reason/note, cancelled SMS | `cancelled` |
| `delivered_at` + delivered SMS + follow-up + customer completed counter | `delivered` |
| Customer completed counter (only) | `completed`, `delivered` |
| Hold fields (follow-up date/note, hold_reason) | `hold` |

> ⚠️ **Deliberate restriction:** `acts_as: "in_courier"` is **blocked in v1** for custom statuses. Recent commits (84686164, d768d899) specifically protect `in_courier` — it must only be set automatically by the Steadfast submission flow, and stock-reduction double-execution bugs live exactly here. The registry will reject creating a custom status with `acts_as: "in_courier"` and the UI explains why. If the client genuinely needs it later, it becomes a v2 flag with explicit confirmation.
>
> The `hand_delivery` / `hand_delivery_completed` pair has the same stock-reduction sensitivity as in_courier; same restriction applies (`acts_as` options exclude them; they remain built-in-only).

**Timestamps & counters:** side effects use the same idempotency guards that exist today (`if (!order.delivered_at)`, `if (!order.cancelled_at)`), so a custom status can't double-increment customer counters.

**SMS templates:** v1 maps custom statuses to the **SMS of their `acts_as` category** (e.g., a cancelled-like custom status sends the `order_cancelled` SMS). Per-status custom SMS templates are listed as future scope in §16.

---

## 11. Integration Points — Every File That Must Change

### A. New files (feature module)
| File | Purpose |
|---|---|
| `src/features/admin/generalSettings/orderStatus/schema/orderStatusSchema.ts` | Mongoose model |
| `src/features/admin/generalSettings/orderStatus/types/orderStatusTypes.ts` | TS interfaces |
| `src/features/admin/generalSettings/orderStatus/validation/orderStatusValidation.ts` | Zod schemas for create/update |
| `src/features/admin/generalSettings/orderStatus/lib/orderStatusRegistry.ts` | **Server registry** (merge + cache + transitions) |
| `src/features/admin/generalSettings/orderStatus/lib/validateOrderStatus.ts` | Mongoose validator |
| `src/features/admin/generalSettings/orderStatus/lib/orderStatusService.ts` | CRUD logic + usage counts + cache invalidation |
| `src/features/admin/generalSettings/orderStatus/components/OrderStatusSection.tsx` | Settings card (list + add button) |
| `src/features/admin/generalSettings/orderStatus/components/OrderStatusDialog.tsx` | Create/Edit dialog (color, acts_as, transitions) |
| `src/hooks/useOrderStatuses.ts` + `src/store/order-status-store.ts` | Client registry hook + store |
| `src/app/api/admin/order-statuses/route.ts` + `…/[id]/route.ts` + `…/active/route.ts` | APIs |

### B. Modified files
| File | Change |
|---|---|
| [`orderSchema.ts`](../src/features/admin/orders/schema/orderSchema.ts) | Relax `order_status` enum → registry-backed validator |
| [`order-management/orders/utils/constant.ts`](../src/features/admin/order-management/orders/utils/constant.ts) | `allStatus`/`orderStatus`/`STATUS_TRANSITIONS` become re-exports from the new single constants file (backward compatible) |
| [`orders/constants/order-constants.ts`](../src/features/admin/orders/constants/order-constants.ts) | Becomes home of `BUILTIN_ORDER_STATUSES` + `BUILTIN_STATUS_TRANSITIONS` (single built-in source) |
| [`update-order-status/route.ts`](../src/app/api/admin/order-management/update-order-status/route.ts) | Delete local `STATUS_TRANSITIONS`; use `assertTransitionAllowed` + `acts_as` for all business-logic branches |
| [`bulk-status-update/route.ts`](../src/app/api/admin/orders/bulk-status-update/route.ts) | Same swap; include custom statuses in allowed transitions |
| [`orderUpdateService.ts`](../src/features/admin/order-details/services/orderUpdateService.ts) | `getAllowedStatusTransitions()` → delegate to registry snapshot (async fetch, cached) |
| [`OrderSummarySidebar.tsx`](../src/features/admin/order-details/components/OrderSummarySidebar.tsx) | `ORDER_STATUSES` + local `requiredPermissionForStatus` default branch → registry list; custom statuses use `ORDER.SINGLE_UPDATE_STATUS` permission |
| [`OrderDetailsTable.tsx`](../src/features/admin/order-management/orders/components/OrderDetailsTable.tsx) | Status column labels + bulk-change modal options from registry (`resolve()` for colors) |
| [`OrderStatusButtons.tsx`](../src/features/admin/order-management/orders/components/OrderStatusButtons.tsx) | Tabs built from merged list (custom tabs appear with counts from the existing `orderStatusCount` aggregation — **no aggregation change needed** since it groups by stored value) |
| [`FilterComponent.tsx`](../src/features/admin/order-management/orders/components/FilterComponent.tsx) | Status dropdown ← registry list (replaces `allStatus`) |
| [`OrderPreviousStatus.tsx`](../src/features/admin/order-management/orders/components/OrderPreviousStatus.tsx) | Labels via registry |
| [`orderStatusFormatter.ts`](../src/utils/orderStatusFormatter.ts) | `getStatusConfig` accepts any string; unknown slugs → prettified neutral badge instead of silently "Other"; transition helpers delegate to snapshot |
| [`echoreach-ivr webhook`](../src/app/api/webhooks/echoreach-ivr/route.ts) + [`process-responses`](../src/app/api/admin/ivr/process-responses/route.ts) | Transition checks via registry |
| [`track-order/route.ts`](../src/app/api/track-order/route.ts) | Return resolved label so customer UI shows proper names |
| [`menuData.ts`](../src/data/menuData.ts) | *(nothing — lives under existing Settings)* |
| [`models.ts`](../src/database/models.ts) | Register `OrderStatusModel` |
| [`permission/lib/constants.ts`](../src/features/admin/permission/lib/constants.ts) | Add `SETTINGS.ORDER_STATUS` |
| [`OrderSettings.tsx`](../src/features/admin/OrderSettings/components/OrderSettings.tsx) + settings general page | Render new `OrderStatusSection` |

### C. Audited, no change needed
- Order list aggregation / `orderStatusCount` — groups by stored string; custom values appear automatically.
- Dashboard status cards — use formatter fallback; verified graceful with registry colors.
- Reports (employee-performance, summary) — status filters read from same constants being swapped.
- Import orders route — status validation will pass through the relaxed schema + registry validator.

---

## 12. Permissions

| Action | Permission | Notes |
|---|---|---|
| Create/edit/deactivate custom statuses | **`SETTINGS.ORDER_STATUS`** (new) | Granted to masteradmin & superadmin by default; assignable to admin roles via existing Role management UI |
| **Selecting** a custom status when updating an order | `ORDER.SINGLE_UPDATE_STATUS` (existing) | The `requiredPermissionForStatus()` switch already falls back to this for unknown statuses — custom statuses work with zero per-status permission setup |
| Viewing custom statuses in dropdowns/tabs | any order-view permission | Labels are non-sensitive config |

Optionally (v2): per-custom-status permission, where the admin picks an existing `ORDER_*` permission in the dialog — the registry exposes `requiredPermission` per status and the sidebar consumes it. Cheap to add later because the registry is the single lookup point.

---

## 13. Implementation Phases

Each phase is independently deployable and leaves the system fully functional.

### Phase 1 — Foundation (data + registry)
1. `OrderStatus` schema/model + types + validation + register in `models.ts`.
2. Consolidate built-in statuses: single `BUILTIN_ORDER_STATUSES` + `BUILTIN_STATUS_TRANSITIONS` in `order-constants.ts`; old locations re-export.
3. Server registry: merge logic, TTL cache, `assertTransitionAllowed`, `getActsAs`, prettify fallback.
4. Relax `order_status` enum → registry validator.
5. **Ship check:** zero behavior change; all existing flows pass.

### Phase 2 — CRUD APIs + Settings UI
1. `/api/admin/order-statuses` routes (guarded, cache-invalidating).
2. `OrderStatusSection` + `OrderStatusDialog` in Settings → Order Settings.
3. `SETTINGS.ORDER_STATUS` permission + default grants.
4. Client store + `useOrderStatuses` hook consuming `/active`.
5. **Ship check:** client can create/edit/deactivate statuses; they exist in DB but aren't yet surfaced in order flows (harmless).

### Phase 3 — Order flow integration (the cutover)
1. `update-order-status` + `bulk-status-update` routes → registry validation + `acts_as` business logic.
2. `OrderSummarySidebar`, `OrderDetailsTable` (column + bulk modal), `FilterComponent`, `OrderStatusButtons`, `OrderPreviousStatus` → registry hook.
3. `orderUpdateService` transitions → registry snapshot.
4. `orderStatusFormatter` graceful unknown-status rendering.
5. **Ship check:** a created status appears in tabs (with counts), filter, dropdowns; transitions enforced identically client & server.

### Phase 4 — Automation surfaces + customer display
1. IVR webhook & process-responses → registry transitions (auto-confirm/cancel work against custom statuses correctly).
2. `track-order` returns resolved labels; customer tracking page renders them.
3. Import-orders path sanity check with custom statuses.

### Phase 5 — Hardening & docs
1. Edge-case suite (§15).
2. Update `PROJECT_DOCUMENTATION.md` (new model, APIs, module entry).
3. Optional: seed one example status in staging and walk the client through creating "their" real statuses.

---

## 14. Edge Cases & Safety Rules

| Scenario | Behavior |
|---|---|
| Deactivate a status that has orders | Orders keep the slug; badge renders prettified gray; status is excluded from dropdowns/tabs/filters; acts_as logic still resolves (registry keeps inactive configs for resolution) so further transitions still work |
| Delete a status with orders | Blocked (409) with usage count shown; UI suggests deactivate |
| Rename | Label freely renameable (affects display only); slug immutable (stored on orders) |
| Slug collision with built-in | Rejected at create |
| Duplicate names (case-insensitive) | Rejected |
| Custom → custom chains | Supported in both `available_from` and `transitions_to`; one-pass registry build |
| Circular references (A→B, B→A) | Allowed intentionally (states can revisit each other, mirroring e.g. pending ⇄ hold today); terminal categories (`completed`) are protected by the built-in matrix |
| A custom status references a deleted custom status in transitions | Dangling slug ignored at merge time (logged) |
| Order stuck on deactivated status | `acts_as` fallback transitions let it move to the base category's exits (e.g., cancelled-like → pending/processing) |
| JWT bloat / Cloudflare 502 | Registry data is **never** put in the session token — fetched via `/active` endpoint & server cache |
| Cache staleness across serverless instances | 60s TTL bounds staleness; CRUD responses trigger revalidation; acceptable for status config |
| Existing orders mid-deploy | No migration needed — nothing stored changes; enum relaxation is backward compatible |

---

## 15. Testing Checklist

**Registry unit-level**
- [ ] Merge correctness: built-ins intact; custom inbound/outbound edges added; protected edges never removed
- [ ] `assertTransitionAllowed` accepts/rejects the §9.4 example matrix exactly
- [ ] Unknown/inactive slug resolution → prettified fallback config

**Status CRUD**
- [ ] Create with defaults; create with custom transitions; duplicate name/slug rejected; built-in slug rejected
- [ ] Update label/color/sort/active; slug immutability enforced
- [ ] Delete blocked with usage count; delete allowed at 0 usage
- [ ] Permission: non-`SETTINGS.ORDER_STATUS` admin gets 403 on CRUD; can still read `/active`

**Order flows**
- [ ] Single update: custom status offered exactly per `available_from`; server rejects disallowed transition with clear error
- [ ] Bulk update from a built-in tab: custom target offered; per-order current-status check respected
- [ ] `acts_as: completed-like` custom status triggers auto-pay + follow-up + completed SMS + customer counter **once** (idempotency)
- [ ] `acts_as: cancelled-like` custom sets `cancelled_at` + reason; **no** stock restore regression for built-in cancelled
- [ ] No `acts_as` option offers in_courier/hand_delivery behavior
- [ ] Tabs show custom status with live count; filter returns those orders; count aggregation unchanged

**Automation & external**
- [ ] IVR confirm/cancel path validates against merged map
- [ ] Steadfast webhook auto-completion unaffected (built-in `in_courier` → delivered path untouched)
- [ ] track-order shows custom label; cancelled orders still excluded

**UI/UX**
- [ ] Badge colors/icons correct in table, details page, tabs
- [ ] Deactivated status: hidden from pickers, old orders render gracefully, transitions out still possible
- [ ] `npm run type-check` and `npm run lint` clean

---

## 16. What Is Explicitly Out of Scope (proposed v2)

- Per-custom-status SMS templates & notification preferences
- Per-custom-status granular permissions (beyond `SINGLE_UPDATE_STATUS`)
- Editing built-in status transitions/colors from UI
- Custom status display on customer-facing order-history pages with custom ordering
- Status-level SLA timers / auto-escalation (overlaps with follow-up system)
- Multi-language status labels

---

## Summary for the Client

1. **Where to create statuses:** Settings → General → Order Settings tab → new **"Order Statuses"** card (next to Cancel Reasons), with a proper dialog for name, color, icon, behavior, and transition rules.
2. **They behave like real statuses:** they appear in the status tabs with counts, filters, single & bulk update dropdowns, respect your transition hierarchy, render everywhere with their own color/icon, and run the same business automation as the built-in status they're based on.
3. **The system stays safe:** core statuses (`in_courier`, `completed`, etc.) and their automation remain code-protected; custom statuses can only *extend* the hierarchy, never break stock, COD, or Steadfast logic; historical orders are never damaged by editing or deactivating statuses.
