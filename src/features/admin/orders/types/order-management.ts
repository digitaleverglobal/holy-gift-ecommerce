import { z } from "zod";
import { DateRange } from "react-day-picker";

// ==================== FILTER TYPES ====================

export interface OrderManagementFilters {
  // Date range filters
  orderCreatedAt?: DateRange;
  courierSubmittedAt?: DateRange;
  noteAddedAt?: DateRange;
  orderStatusAddedAt?: DateRange;

  // Select filters
  employee?: string;
  orderStatus?: string;
  orderSource?: string;
  orderTag?: string;
  courier?: string;
  courierStatus?: string;
  courierSuccessRate?: string;
  product?: string;
  paymentStatus?: string;
  district?: string;

  // Boolean filters
  courierCharged?: boolean;
  duplicateOrder?: boolean;

  // Search
  search?: string;
}

// ==================== ZOD VALIDATION SCHEMAS ====================

export const orderManagementFiltersSchema = z.object({
  // Date ranges - will be converted from DateRange to string for URL params
  orderCreatedStartDate: z.string().optional(),
  orderCreatedEndDate: z.string().optional(),
  courierSubmittedStartDate: z.string().optional(),
  courierSubmittedEndDate: z.string().optional(),
  noteAddedStartDate: z.string().optional(),
  noteAddedEndDate: z.string().optional(),
  orderStatusAddedAtFrom: z.string().optional(),
  orderStatusAddedAtTo: z.string().optional(),

  // Select filters
  employee: z.string().optional(),
  orderStatus: z.string().optional(),
  orderSource: z.string().optional(),
  orderTag: z.string().optional(),
  courier: z.string().optional(),
  courierStatus: z.string().optional(),
  courierSuccessRate: z.string().optional(),
  product: z.string().optional(),
  paymentStatus: z.string().optional(),
  sellType: z.string().optional(),

  // Boolean filters
  courierCharged: z
    .string()
    .optional()
    .transform((val) => {
      if (val === "true") return true;
      if (val === "false") return false;
      return undefined;
    }),
  duplicateOrder: z
    .string()
    .optional()
    .transform((val) => {
      if (val === "true") return true;
      if (val === "false") return false;
      return undefined;
    }),

  // Search and pagination
  search: z.string().optional(),
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : 20)),

  // Tab filter
  tab: z.string().optional().default("all"),
});

export type OrderManagementFiltersParams = z.infer<
  typeof orderManagementFiltersSchema
>;

// ==================== TABLE DATA TYPES ====================

export interface OrderTableData {
  _id: string;
  invoice_id: string;
  status: string;
  notes: string;

  // Commerce channel provenance
  source_channel?: "internal" | "woocommerce" | "shopify" | "custom" | "pos";
  source_store_name_snapshot?: string;
  external_order_number?: string;
  woo_status?: string;
  shopify_status?: string;
  shopify_financial_status?: string;
  shopify_fulfillment_status?: string;
  sync_status?: "synced" | "pending" | "needs_review" | "error";

  // Customer info
  customer: {
    _id: string;
    name: string;
    phone: string;
    email?: string;
    is_snapshot?: boolean;
  };

  // Products
  items: Array<{
    _id: string;
    product_variant_id?: {
      product_id: {
        name: string;
      } | null;
      color?: string;
      size?: string;
    } | null;
    product_title_snapshot?: string;
    variant_title_snapshot?: string;
    sku_snapshot?: string;
    mapping_status?: "mapped" | "unmapped" | "conflict" | "ignored";
    quantity: number;
    unit_price: number;
    subtotal: number;
  }>;

  // Dates
  createdAt: string;
  updatedAt: string;

  // Address
  address: string;

  // Courier info
  courier?: string;
  courier_inv_id?: string;
  courier_status?: string;
  courier_submitted_at?: string;
  steadfast_consignment_id?: number;
  steadfast_tracking_code?: string;
  steadfast_tracking_link?: string;
  steadfast_status?: string;

  // Money
  subtotal: number;
  discount_amount: number;
  grand_total: number;
  paid_amount: number;
  due_amount: number;

  // Assignment
  assigned_to?: {
    _id: string;
    name: string;
    email: string;
  };

  // Order source
  order_source?: {
    _id: string;
    name: string;
  };

  // Payment status
  payment_status: string;

  // Cross-sell tracking
  has_additional_products?: boolean;
  sale_type?: "normal" | "cs_sell" | "ts_sell";
  additional_products_amount?: number;

  // Bump order tracking
  is_bump_order?: boolean;
  parent_order_id?: string | null;
  parent_order?: {
    _id: string;
    invoice_id: string;
  };
}

// ==================== COURIER TRACKING MODAL TYPES ====================

export interface CourierTrackingData {
  orderId: string;
  invoiceId: string;
  courierInvoiceNumber: string;
  courierName: string;
  steadfastStatus: string;
  submittedAt: string;

  // Tracking history
  trackingHistory: Array<{
    status: string;
    timestamp: string;
    description: string;
    location?: string;
  }>;

  // Success metrics for this customer/phone
  customerSuccessMetrics: {
    totalOrders: number;
    successCount: number;
    failedCount: number;
    successPercentage: number;

    // By courier breakdown
    courierBreakdown: {
      [courier: string]: {
        total: number;
        success: number;
        failed: number;
        percentage: number;
      };
    };
  };
}

// ==================== TAB CONFIGURATION ====================

export const ORDER_STATUS_TABS = [
  { value: "all", label: "All", count: 0 },
  { value: "pending", label: "Pending", count: 0 },
  { value: "confirmed", label: "Confirmed", count: 0 },
  { value: "failed", label: "Failed", count: 0 },
  { value: "hold", label: "Hold", count: 0 },
  { value: "in_courier", label: "In Courier", count: 0 },
  { value: "processing", label: "Processing", count: 0 },
  { value: "cod_changed", label: "COD Changed", count: 0 },
  { value: "delivered", label: "Delivered", count: 0 },
  { value: "completed", label: "Completed", count: 0 },
  { value: "cancelled", label: "Canceled", count: 0 },
  { value: "pending_return", label: "Pending Return", count: 0 },
  { value: "returned", label: "Returned", count: 0 },
] as const;

// ==================== FILTER OPTIONS ====================

export const COURIER_SUCCESS_RATE_OPTIONS = [
  { value: "all", label: "All" },
  { value: "above_80", label: "Above 80%" },
  { value: "60_80", label: "60% - 80%" },
  { value: "40_60", label: "40% - 60%" },
  { value: "below_40", label: "Below 40%" },
] as const;

export const COURIER_CHARGED_OPTIONS = [
  { value: "all", label: "All" },
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
] as const;

export const DUPLICATE_ORDER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
] as const;

export const SELL_TYPE_OPTIONS = [
  { value: "all", label: "All" },
  { value: "bump", label: "Bump" },
  { value: "cross", label: "Cross" },
] as const;

// ==================== API RESPONSE TYPES ====================

export interface OrderManagementApiResponse {
  success: boolean;
  data: {
    orders: OrderTableData[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
    };
    tabCounts: {
      [key: string]: number;
    };
    filterOptions: {
      employees: Array<{ _id: string; name: string; email: string }>;
      orderSources: Array<{ _id: string; name: string }>;
      orderTags: Array<{ _id: string; name: string }>;
      products: Array<{ _id: string; name: string }>;
    };
  };
  message: string;
}

// ==================== FORM TYPES ====================

export interface OrderManagementFormData {
  // Date ranges
  orderCreatedAt?: DateRange;
  courierSubmittedAt?: DateRange;
  noteAddedAt?: DateRange;

  // Selects
  employee: string;
  orderStatus: string;
  orderSource: string;
  orderTag: string;
  courier: string;
  courierStatus: string;
  courierSuccessRate: string;
  product: string;
  paymentStatus: string;

  // Toggles
  courierCharged: string;
  duplicateOrder: boolean;

  // Search
  search: string;
}

export const orderManagementFormSchema = z.object({
  // Date ranges are handled separately as DateRange objects
  employee: z.string().default("all"),
  orderStatus: z.string().default("all"),
  orderSource: z.string().default("all"),
  orderTag: z.string().default("all"),
  courier: z.string().default("all"),
  courierStatus: z.string().default("all"),
  courierSuccessRate: z.string().default("all"),
  product: z.string().default("all"),
  paymentStatus: z.string().default("all"),
  courierCharged: z.string().default("all"),
  duplicateOrder: z.boolean().default(false),
  search: z.string().default(""),
});

export type OrderManagementFormValues = z.infer<
  typeof orderManagementFormSchema
>;
