# EchoReach IVR Integration

This document covers the EchoReach SSL Wireless IVR system integrated alongside the existing legacy IVR.

---

## Overview

Two IVR providers are available — **Legacy IVR** and **EchoReach SSL Wireless**. Only one can be active at a time. Switching is done from `/admin/settings/ivr`.

---

## Settings (`/admin/settings/ivr`)

The page now has two tabs:

### Tab 1 — Current IVR
The existing legacy IVR system. Unchanged.

### Tab 2 — EchoReach SSL Wireless
Configure the following:

| Field | Description |
|---|---|
| Email | EchoReach account email |
| Password | EchoReach account password |
| VID | Your assigned VID (e.g. `HLYGIFTHOLYGIFT0364`) |
| Wait Seconds | Seconds to wait before playing voice (default: 5) |

**Global Voice** — Upload a `.wav` file or select from your EchoReach Voice Studio list. Used for all orders unless a product-specific voice is assigned.

**Product Variant Voice Mapping** — Search a product by name, select a variant, assign or upload a voice. Saved as a table with delete option. Used for single-product orders where that variant has a voice assigned.

> Enabling EchoReach automatically disables the Legacy IVR, and vice versa.

---

## How It Works After an Order is Placed

`sendIVRCallAfterOrder()` is called after every order (from both frontend and admin order routes). It now routes automatically:

```
Order Created
    ↓
Is EchoReach enabled?
    ├── YES →  Is it a single-product order?
    │              ├── YES → Does this variant have a voice assigned?
    │              │              ├── YES → Use variant voice_id
    │              │              └── NO  → Use global voice_id
    │              └── NO (multiple products) → Use global voice_id
    │          → Call EchoReach createIvrCall API
    │          → Store client_trans_id in EchoReachIVRCall (for webhook)
    └── NO  → Use Legacy IVR (existing behavior, unchanged)
```

---

## EchoReach API Endpoints Used

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/v1/login` | POST | Get Bearer token (cached 23h in DB) |
| `/api/v1/createIvrCall` | POST | Initiate IVR call with `is_feedback: 1` |
| `/api/v1/createVoiceStudio` | POST | Upload a voice file |
| `/api/v1/getVoiceStudioList` | GET | Fetch available voices |

---

## Webhook

EchoReach calls the webhook URL after the customer receives the call and presses a key.

### URL to set in EchoReach Panel

```
https://yourdomain.com/api/webhooks/echoreach-ivr
```

### Webhook Payload (received from EchoReach)

```json
{
  "vid": "HLYGIFTHOLYGIFT0364",
  "trans_id": 5062700,
  "msisdn": "01533676236",
  "call_received": "1",
  "duration": 45,
  "response_code": "1",
  "voice_duration": 40,
  "call_from": "726969",
  "billing_status": 1,
  "status": "1"
}
```

### Response Code Actions

| `response_code` | Action |
|---|---|
| `"1"` | Order status → **confirmed** + SMS sent to customer |
| `"0"` | Order status → **cancelled** + SMS sent to customer |
| `null` | Staff note added to order: *"IVR Agent (EchoReach) → Call Not received"* |

Matching is done via `client_trans_id` (stored when the call is created) === webhook `trans_id`.

---

## Sidebar Visibility

| Active Provider | `/admin/ivr` Dashboard |
|---|---|
| Legacy IVR | Visible |
| EchoReach | Hidden |

---

## Internal API Routes

| Route | Method | Purpose |
|---|---|---|
| `/api/admin/ivr/echoreach/config` | GET / PUT | Fetch / update EchoReach config |
| `/api/admin/ivr/echoreach/voice/upload` | POST | Upload voice to EchoReach Voice Studio |
| `/api/admin/ivr/echoreach/voice/list` | GET | Fetch voice list from EchoReach |
| `/api/admin/ivr/echoreach/product-voice` | GET / POST | List / create product variant voice mappings |
| `/api/admin/ivr/echoreach/product-voice/[id]` | DELETE | Remove a mapping |
| `/api/admin/ivr/echoreach/product-voice-search` | GET | Search products by name (`?q=`) |
| `/api/webhooks/echoreach-ivr` | POST | Receive webhook from EchoReach |

---

## New Files

| File | Purpose |
|---|---|
| `src/features/admin/ivr/schema/echoReachSettings.schema.ts` | Settings model (credentials, token cache, global voice) |
| `src/features/admin/ivr/schema/echoReachIVRCall.schema.ts` | Call log model |
| `src/features/admin/ivr/schema/echoReachProductVoice.schema.ts` | Product variant → voice mapping model |
| `src/features/admin/ivr/lib/echoReachService.ts` | EchoReach API service layer |
| `src/features/admin/ivr/lib/echoReachTrigger.ts` | Post-order trigger |
| `src/features/admin/ivr/components/EchoReachConfigForm.tsx` | Settings UI component |

## Modified Files

| File | Change |
|---|---|
| `src/features/admin/ivr/lib/ivrTrigger.ts` | Routes to EchoReach first if enabled |
| `src/app/(admin)/admin/settings/ivr/page.tsx` | Two-tab layout |
| `src/app/(admin)/admin/layout.tsx` | Passes `hideIVRDashboard` to Sidebar and Topbar |
| `src/components/Layout/Sidebar/Sidebar.tsx` | Hides `ivr-dashboard` menu item when EchoReach is active |
| `src/components/Layout/Topbar/Topbar.tsx` | Passes `hideIVRDashboard` to mobile Sidebar |
| `src/app/api/admin/ivr/config/route.ts` | Disables EchoReach when legacy IVR is enabled |
| `src/database/models.ts` | Registers 3 new models |
