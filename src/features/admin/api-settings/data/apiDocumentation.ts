import { siteUrl } from "@/config/site";

export type ApiField = [name: string, type: string, description: string];
const pagination = {
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};
const timestamp = "2026-09-12T06:00:00.000Z";
export const commonParameters: ApiField[] = [
  ["page", "integer", "Optional. Default 1; minimum 1."],
  ["limit", "integer", "Optional. Default 10; range 1–100."],
  ["order", "string", "Optional. asc or desc; default desc."],
];
export const paginationFields: ApiField[] = [
  ["page / limit", "integer", "Current page and maximum records per page."],
  [
    "total / totalPages",
    "integer",
    "Matching records and page count after filtering.",
  ],
  [
    "hasNext / hasPrev",
    "boolean",
    "Whether pagination can move forward or backward.",
  ],
];
export const apiEndpoints = [
  {
    id: "customers",
    title: "Customer history",
    path: "/api/v1/customers/history",
    description:
      "Search customers and retrieve order history, courier metrics, purchased items and contact details.",
    parameters: [
      ...commonParameters,
      [
        "search",
        "string",
        "Optional. Case-insensitive literal search across name, phone, alternative phone, email, address and district. Maximum 100 characters.",
      ],
      [
        "customer_id",
        "string",
        "Optional. Customer ObjectId for an individual record.",
      ],
      [
        "email / address",
        "string",
        "Optional. Case-insensitive literal matching on saved customer fields.",
      ],
      [
        "district / status",
        "string",
        "Optional. Exact matching on saved customer fields; all disables the filter.",
      ],
      ["tag", "string", "Optional. Tag ObjectId, no_tag, or all."],
      [
        "sort",
        "string",
        "Default createdAt. Also name, total_orders, total_order_amount, average_order_value, last_order_date, first_order_date, courier_success_rate, delivered_orders.",
      ],
      ["segment", "string", "new, repeat, one_time, inactive or vip."],
      [
        "created_start_date / created_end_date",
        "date string",
        "Filter customer creation dates.",
      ],
      [
        "order_start_date / order_end_date",
        "date string",
        "Restrict orders used to calculate history and metrics.",
      ],
      [
        "first_order_start_date / first_order_end_date",
        "date string",
        "Filter by first order date.",
      ],
      [
        "last_order_start_date / last_order_end_date",
        "date string",
        "Filter by last order date.",
      ],
      [
        "min_orders / max_orders",
        "number ≥ 0",
        "Inclusive total order count bounds.",
      ],
      [
        "min_order_amount / max_order_amount",
        "number ≥ 0",
        "Inclusive total order amount bounds.",
      ],
      [
        "min_average_order_value / max_average_order_value",
        "number ≥ 0",
        "Inclusive average order value bounds.",
      ],
      [
        "min_courier_orders / max_courier_orders",
        "number ≥ 0",
        "Inclusive courier order count bounds.",
      ],
      [
        "min_success_rate / max_success_rate",
        "number ≥ 0",
        "Inclusive courier success percentage bounds.",
      ],
      [
        "product_ids / product_match",
        "string",
        "Comma-separated product ObjectIds (up to 20); match any (default), all or none.",
      ],
      [
        "status_counts",
        "JSON string",
        'Status count rules, e.g. [{"status":"completed","min":1}]. Up to 20 rules; min/max are optional nonnegative numbers.',
      ],
      [
        "customer_type / courier_success_rate",
        "string",
        "Compatibility filters: customer_type=repeat; courier_success_rate=100 or gt_50, for example. all disables either filter.",
      ],
    ] as ApiField[],
    request: `curl --get '${siteUrl()}/api/v1/customers/history' \\\n  --header "Authorization: Bearer $HOLYGIFT_API_SECRET" \\\n  --header 'Accept: application/json' \\\n  --data-urlencode 'search=+8801700000000' \\\n  --data-urlencode 'page=1' \\\n  --data-urlencode 'limit=10'`,
    response: {
      success: true,
      data: {
        customers: [
          {
            customer_id: "64b000000000000000000001",
            customer_info: {
              name: "Example Customer",
              phone: "+8801700000000",
              alternative_phone: null,
              email: "customer@example.com",
              address: "Example delivery address",
              district: "Dhaka",
            },
            orders: {
              total: 1,
              completed: 1,
              cancelled: 0,
              returned: 0,
              courier_total: 1,
              successful_deliveries: 1,
              failed_deliveries: 0,
              success_rate: "100.0%",
              success_rate_text: "1/1 courier deliveries",
            },
            ordered_products: [
              {
                product_variant_id: "64b000000000000000000002",
                product_name: "Example product",
                sku: "EXAMPLE-01",
                quantity: 2,
                unit_price: 500,
                order_date: timestamp,
                order_status: "completed",
                formatted_date: "9/12/2026",
              },
            ],
            tags: [],
            notes: null,
            status: "active",
            joined: timestamp,
            first_order_date: timestamp,
            last_order_date: timestamp,
            total_order_amount: 1000,
            average_order_value: 1000,
            status_counts: { completed: 1 },
            created_at: timestamp,
            updated_at: timestamp,
          },
        ],
        pagination,
      },
      timestamp,
    },
    fields: [
      [
        "data.customers",
        "Customer[]",
        "Matching customers; an empty array when there are no matches.",
      ],
      ["customer_id", "string", "Customer identifier."],
      [
        "customer_info",
        "object",
        "Name, phone and optional contact/address fields. Address falls back to the latest available order address.",
      ],
      [
        "orders",
        "object",
        "Numeric counts, plus success_rate and success_rate_text strings. success_rate is N/A when no eligible courier orders exist.",
      ],
      [
        "ordered_products",
        "object[]",
        "Item name, variant ID, SKU, numeric quantity/unit_price, order date and status. External items use saved product snapshots when available.",
      ],
      [
        "tags / status_counts",
        "object[] / object",
        "Customer tags and a status-to-order-count mapping.",
      ],
      [
        "total_order_amount / average_order_value",
        "number",
        "Order value totals and average, using the stored currency amounts.",
      ],
      [
        "status / notes",
        "string / string or null",
        "Customer status and optional notes.",
      ],
      [
        "joined / created_at / updated_at",
        "date-time string",
        "Record dates when available.",
      ],
      [
        "first_order_date / last_order_date",
        "date-time string or null",
        "First and last matching order dates.",
      ],
      ["data.pagination", "object", "Pagination metadata described below."],
    ] as ApiField[],
    notes:
      "Optional properties may be omitted or null. The ordered_products array includes matching order items across statuses; consumers can filter order_status. formatted_date is a localized display string; use order_date for date processing. level and min_product_quantity are accepted compatibility parameters but currently do not filter results.",
  },
  {
    id: "agents",
    title: "Agent performance",
    path: "/api/v1/agents/performance",
    description:
      "Retrieve assigned-order counts, monetary totals and completion performance for active agents.",
    parameters: [
      ...commonParameters,
      [
        "search",
        "string",
        "Optional. Case-insensitive literal search on agent name, email or phone. Maximum 100 characters.",
      ],
      [
        "employeeId",
        "string",
        "Optional. Agent ObjectId. Response field names remain employee and employees for compatibility.",
      ],
      [
        "startDate / endDate",
        "date string",
        "Optional. Filter assigned orders by creation date, e.g. 2026-09-01.",
      ],
      [
        "performanceRange",
        "string",
        "Optional. Inclusive percentage range, e.g. 60-100. all disables this filter.",
      ],
      [
        "sort",
        "string",
        "Default performancePercentage. Also name, totalAssigned or completedOrders.",
      ],
    ] as ApiField[],
    request: `curl --get '${siteUrl()}/api/v1/agents/performance' \\\n  --header "Authorization: Bearer $HOLYGIFT_API_SECRET" \\\n  --header 'Accept: application/json' \\\n  --data-urlencode 'search=Example' \\\n  --data-urlencode 'startDate=2026-09-01' \\\n  --data-urlencode 'endDate=2026-09-12' \\\n  --data-urlencode 'page=1' \\\n  --data-urlencode 'limit=10'`,
    response: {
      success: true,
      data: {
        employees: [
          {
            _id: "64b000000000000000000003",
            employee: {
              _id: "64b000000000000000000003",
              name: "Example Agent",
              email: "agent@example.com",
              phone: "01700000001",
              role: "admin",
            },
            totalAssigned: 4,
            totalAssignedAmount: 4000,
            completedOrders: 3,
            completedAmount: 3000,
            deliveredOrders: 0,
            deliveredAmount: 0,
            cancelledOrders: 1,
            cancelledAmount: 1000,
            pendingOrders: 0,
            pendingAmount: 0,
            processingOrders: 0,
            inCourierOrders: 0,
            returnedOrders: 0,
            otherStatusOrders: 0,
            performancePercentage: 75,
            totalOrderAmount: 4000,
            lastActiveDate: timestamp,
          },
        ],
        pagination,
      },
      timestamp,
    },
    fields: [
      [
        "data.employees",
        "AgentPerformance[]",
        "Matching active agents; empty when none match.",
      ],
      [
        "_id / employee",
        "string / object",
        "Agent identifier and profile (name, email, optional phone/image, role).",
      ],
      [
        "totalAssigned",
        "number",
        "Count of assigned orders in the date range.",
      ],
      [
        "completedOrders / deliveredOrders / cancelledOrders / pendingOrders",
        "number",
        "Separate counts for each order status.",
      ],
      [
        "processingOrders / inCourierOrders / returnedOrders / otherStatusOrders",
        "number",
        "Remaining status counts; returnedOrders includes partially_returned.",
      ],
      [
        "totalAssignedAmount / totalOrderAmount",
        "number",
        "Sum of assigned order grand totals.",
      ],
      [
        "completedAmount / deliveredAmount / cancelledAmount / pendingAmount",
        "number",
        "Sum of order grand totals for each status.",
      ],
      [
        "performancePercentage",
        "number",
        "completedOrders ÷ totalAssigned × 100, rounded to two decimals. Zero when no orders are assigned.",
      ],
      [
        "lastActiveDate",
        "date-time string or null",
        "Most recent assigned order creation date.",
      ],
      ["data.pagination", "object", "Pagination metadata described below."],
    ] as ApiField[],
    notes:
      "Only active users with role admin are included. Delivered orders are separate from completed orders in the performance calculation. Safe mode returns HTTP 200 with data: [] for this endpoint, preserving the report behavior.",
  },
];
export const errorExample = {
  success: false,
  error: { message: "Missing or invalid API secret", code: 401 },
  timestamp,
};
export const httpStatuses: ApiField[] = [
  [
    "200",
    "Success",
    "JSON data returned. No matches normally returns an empty records array.",
  ],
  [
    "400",
    "Invalid parameters",
    "Query validation failed; error.details may describe the invalid fields.",
  ],
  [
    "401",
    "Unauthorized",
    "Secret is missing, malformed, unknown or deleted. Session cookies do not replace the secret.",
  ],
  [
    "500",
    "Server error",
    "The request could not be processed. Retry later or contact the administrator.",
  ],
];
