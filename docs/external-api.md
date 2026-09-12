# HolyGift REST API · v1

## Authentication

Base URL: `https://holygift.com.bd`  
Local development: `http://localhost:3000`

Generate a secret in **Settings > API** and send it in every request:

`Authorization: Bearer <API_SECRET>`

No application session or cookie is required. Use the full copied secret, not
the masked preview. GET requests use query parameters and have no request body.

```sh
export HOLYGIFT_API_SECRET='YOUR_GENERATED_SECRET'
```

Replace the placeholder with your generated secret. All examples below use
fictional records and production URLs; substitute the local origin for development.
Use `--data-urlencode` to preserve characters such as the `+` in phone numbers.

## Customer history

`GET /api/v1/customers/history`

Search customers and retrieve order history, courier metrics, purchased items and contact details.

### Request example

```sh
curl --get 'https://holygift.com.bd/api/v1/customers/history' \
  --header "Authorization: Bearer $HOLYGIFT_API_SECRET" \
  --header 'Accept: application/json' \
  --data-urlencode 'search=+8801700000000' \
  --data-urlencode 'page=1' \
  --data-urlencode 'limit=10'
```

### Query parameters

| Parameter | Type | Description |
| --- | --- | --- |
| page | integer | Optional. Default 1; minimum 1. |
| limit | integer | Optional. Default 10; range 1–100. |
| order | string | Optional. asc or desc; default desc. |
| search | string | Optional. Case-insensitive literal search across name, phone, alternative phone, email, address and district. Maximum 100 characters. |
| customer_id | string | Optional. Customer ObjectId for an individual record. |
| email / address | string | Optional. Case-insensitive literal matching on saved customer fields. |
| district / status | string | Optional. Exact matching on saved customer fields; all disables the filter. |
| tag | string | Optional. Tag ObjectId, no_tag, or all. |
| sort | string | Default createdAt. Also name, total_orders, total_order_amount, average_order_value, last_order_date, first_order_date, courier_success_rate, delivered_orders. |
| segment | string | new, repeat, one_time, inactive or vip. |
| created_start_date / created_end_date | date string | Filter customer creation dates. |
| order_start_date / order_end_date | date string | Restrict orders used to calculate history and metrics. |
| first_order_start_date / first_order_end_date | date string | Filter by first order date. |
| last_order_start_date / last_order_end_date | date string | Filter by last order date. |
| min_orders / max_orders | number ≥ 0 | Inclusive total order count bounds. |
| min_order_amount / max_order_amount | number ≥ 0 | Inclusive total order amount bounds. |
| min_average_order_value / max_average_order_value | number ≥ 0 | Inclusive average order value bounds. |
| min_courier_orders / max_courier_orders | number ≥ 0 | Inclusive courier order count bounds. |
| min_success_rate / max_success_rate | number ≥ 0 | Inclusive courier success percentage bounds. |
| product_ids / product_match | string | Comma-separated product ObjectIds (up to 20); match any (default), all or none. |
| status_counts | JSON string | Status count rules, e.g. [{"status":"completed","min":1}]. Up to 20 rules; min/max are optional nonnegative numbers. |
| customer_type / courier_success_rate | string | Compatibility filters: customer_type=repeat; courier_success_rate=100 or gt_50, for example. all disables either filter. |

### Response example

HTTP 200 · `application/json`

```json
{
  "success": true,
  "data": {
    "customers": [
      {
        "customer_id": "64b000000000000000000001",
        "customer_info": {
          "name": "Example Customer",
          "phone": "+8801700000000",
          "alternative_phone": null,
          "email": "customer@example.com",
          "address": "Example delivery address",
          "district": "Dhaka"
        },
        "orders": {
          "total": 1,
          "completed": 1,
          "cancelled": 0,
          "returned": 0,
          "courier_total": 1,
          "successful_deliveries": 1,
          "failed_deliveries": 0,
          "success_rate": "100.0%",
          "success_rate_text": "1/1 courier deliveries"
        },
        "ordered_products": [
          {
            "product_variant_id": "64b000000000000000000002",
            "product_name": "Example product",
            "sku": "EXAMPLE-01",
            "quantity": 2,
            "unit_price": 500,
            "order_date": "2026-09-12T06:00:00.000Z",
            "order_status": "completed",
            "formatted_date": "9/12/2026"
          }
        ],
        "tags": [],
        "notes": null,
        "status": "active",
        "joined": "2026-09-12T06:00:00.000Z",
        "first_order_date": "2026-09-12T06:00:00.000Z",
        "last_order_date": "2026-09-12T06:00:00.000Z",
        "total_order_amount": 1000,
        "average_order_value": 1000,
        "status_counts": {
          "completed": 1
        },
        "created_at": "2026-09-12T06:00:00.000Z",
        "updated_at": "2026-09-12T06:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1,
      "hasNext": false,
      "hasPrev": false
    }
  },
  "timestamp": "2026-09-12T06:00:00.000Z"
}
```

### Response fields

| Field | Type | Description |
| --- | --- | --- |
| data.customers | Customer[] | Matching customers; an empty array when there are no matches. |
| customer_id | string | Customer identifier. |
| customer_info | object | Name, phone and optional contact/address fields. Address falls back to the latest available order address. |
| orders | object | Numeric counts, plus success_rate and success_rate_text strings. success_rate is N/A when no eligible courier orders exist. |
| ordered_products | object[] | Item name, variant ID, SKU, numeric quantity/unit_price, order date and status. External items use saved product snapshots when available. |
| tags / status_counts | object[] / object | Customer tags and a status-to-order-count mapping. |
| total_order_amount / average_order_value | number | Order value totals and average, using the stored currency amounts. |
| status / notes | string / string or null | Customer status and optional notes. |
| joined / created_at / updated_at | date-time string | Record dates when available. |
| first_order_date / last_order_date | date-time string or null | First and last matching order dates. |
| data.pagination | object | Pagination metadata described below. |

Optional properties may be omitted or null. The ordered_products array includes matching order items across statuses; consumers can filter order_status. formatted_date is a localized display string; use order_date for date processing. level and min_product_quantity are accepted compatibility parameters but currently do not filter results.

## Agent performance

`GET /api/v1/agents/performance`

Retrieve assigned-order counts, monetary totals and completion performance for active agents.

### Request example

```sh
curl --get 'https://holygift.com.bd/api/v1/agents/performance' \
  --header "Authorization: Bearer $HOLYGIFT_API_SECRET" \
  --header 'Accept: application/json' \
  --data-urlencode 'search=Example' \
  --data-urlencode 'startDate=2026-09-01' \
  --data-urlencode 'endDate=2026-09-12' \
  --data-urlencode 'page=1' \
  --data-urlencode 'limit=10'
```

### Query parameters

| Parameter | Type | Description |
| --- | --- | --- |
| page | integer | Optional. Default 1; minimum 1. |
| limit | integer | Optional. Default 10; range 1–100. |
| order | string | Optional. asc or desc; default desc. |
| search | string | Optional. Case-insensitive literal search on agent name, email or phone. Maximum 100 characters. |
| employeeId | string | Optional. Agent ObjectId. Response field names remain employee and employees for compatibility. |
| startDate / endDate | date string | Optional. Filter assigned orders by creation date, e.g. 2026-09-01. |
| performanceRange | string | Optional. Inclusive percentage range, e.g. 60-100. all disables this filter. |
| sort | string | Default performancePercentage. Also name, totalAssigned or completedOrders. |

### Response example

HTTP 200 · `application/json`

```json
{
  "success": true,
  "data": {
    "employees": [
      {
        "_id": "64b000000000000000000003",
        "employee": {
          "_id": "64b000000000000000000003",
          "name": "Example Agent",
          "email": "agent@example.com",
          "phone": "01700000001",
          "role": "admin"
        },
        "totalAssigned": 4,
        "totalAssignedAmount": 4000,
        "completedOrders": 3,
        "completedAmount": 3000,
        "deliveredOrders": 0,
        "deliveredAmount": 0,
        "cancelledOrders": 1,
        "cancelledAmount": 1000,
        "pendingOrders": 0,
        "pendingAmount": 0,
        "processingOrders": 0,
        "inCourierOrders": 0,
        "returnedOrders": 0,
        "otherStatusOrders": 0,
        "performancePercentage": 75,
        "totalOrderAmount": 4000,
        "lastActiveDate": "2026-09-12T06:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1,
      "hasNext": false,
      "hasPrev": false
    }
  },
  "timestamp": "2026-09-12T06:00:00.000Z"
}
```

### Response fields

| Field | Type | Description |
| --- | --- | --- |
| data.employees | AgentPerformance[] | Matching active agents; empty when none match. |
| _id / employee | string / object | Agent identifier and profile (name, email, optional phone/image, role). |
| totalAssigned | number | Count of assigned orders in the date range. |
| completedOrders / deliveredOrders / cancelledOrders / pendingOrders | number | Separate counts for each order status. |
| processingOrders / inCourierOrders / returnedOrders / otherStatusOrders | number | Remaining status counts; returnedOrders includes partially_returned. |
| totalAssignedAmount / totalOrderAmount | number | Sum of assigned order grand totals. |
| completedAmount / deliveredAmount / cancelledAmount / pendingAmount | number | Sum of order grand totals for each status. |
| performancePercentage | number | completedOrders ÷ totalAssigned × 100, rounded to two decimals. Zero when no orders are assigned. |
| lastActiveDate | date-time string or null | Most recent assigned order creation date. |
| data.pagination | object | Pagination metadata described below. |

Only active users with role admin are included. Delivered orders are separate from completed orders in the performance calculation. Safe mode returns HTTP 200 with data: [] for this endpoint, preserving the report behavior.

## Pagination and dates

Defaults are `page=1` and `limit=10`. Both must be positive integers; limit
cannot exceed 100. Filtering occurs before pagination. Use
`data.pagination.hasNext` to determine whether to request the next page.

| Field | Type | Description |
| --- | --- | --- |
| page / limit | integer | Current page and maximum records per page. |
| total / totalPages | integer | Matching records and page count after filtering. |
| hasNext / hasPrev | boolean | Whether pagination can move forward or backward. |

Date filters accept ISO date strings. End-date filters include the end of the
day in the server timezone. JSON timestamps are ISO 8601 strings. Optional
properties may be omitted or null. The agent endpoint preserves an existing
edge case: if no active employees match the initial search, pagination.page
is 1 even if a different page was requested.

## Response envelope and errors

Success responses contain `success: true`, `data` and `timestamp`.
Successful external responses use `Cache-Control: no-store`.
Error responses contain `success: false`, `error.message` (string),
`error.code` (number), optional `error.details`, and `timestamp`.

| HTTP status | Type | Description |
| --- | --- | --- |
| 200 | Success | JSON data returned. No matches normally returns an empty records array. |
| 400 | Invalid parameters | Query validation failed; error.details may describe the invalid fields. |
| 401 | Unauthorized | Secret is missing, malformed, unknown or deleted. Session cookies do not replace the secret. |
| 500 | Server error | The request could not be processed. Retry later or contact the administrator. |

### Missing, invalid or deleted secret

```json
{
  "success": false,
  "error": {
    "message": "Missing or invalid API secret",
    "code": 401
  },
  "timestamp": "2026-09-12T06:00:00.000Z"
}
```

The employee report's safe-mode response is HTTP 200 with `data: []`.
Customers normally return `data.customers: []` for no results; agents normally
return `data.employees: []`.

## Secret management

Only Super Admins can generate, list, reveal, copy and delete secrets. New keys
are initially displayed in full. Saved keys are masked as `hg_********abcd`;
the eye icon reveals or hides the value and Copy copies the complete key.

New secrets retain their SHA-256 authentication hash and an AES-256-GCM encrypted
copy for retrieval. Encryption uses a domain-separated key derived from
`NEXTAUTH_SECRET`. Keep that configuration stable and backed up: changing it
prevents decryption of existing encrypted keys (hash-based authentication still
works). List responses contain only metadata and `canReveal`, never ciphertext,
hashes or plaintext. The reveal endpoint requires a Super Admin session and
returns `Cache-Control: no-store`.

Older hash-only keys cannot be reconstructed. They remain valid until deleted,
but reveal/copy are disabled; generate a new key to use those controls. Database
IDs are not displayed in the UI.

Deleting a secret revokes subsequent requests with that secret and does not
affect other secrets. These management endpoints require a Super Admin session:

| Method | Path | Result |
| --- | --- | --- |
| GET | /api/admin/settings/api-secrets | Saved secret metadata; no hashes or plaintext |
| POST | /api/admin/settings/api-secrets | HTTP 201 with data.secret, _id, preview and createdAt |
| GET | /api/admin/settings/api-secrets/{id} | Reveals data.secret; older unrecoverable or missing keys return 404 |
| DELETE | /api/admin/settings/api-secrets/{id} | Removes the selected secret |

## Implementation and verification

External query services, validation, calculations and formatting are owned by
`src/features/external-api/v1`, independently of admin report services.
Database models, connection, secret authentication, response utilities and the
safe-mode check are shared infrastructure.

Run `node --test scripts/verify-external-api.cjs` for isolated authentication,
revocation, pagination, search and response-contract checks. Tests use in-memory
substitutes and do not contact production.
