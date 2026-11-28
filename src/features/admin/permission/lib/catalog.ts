/**
 * Permission catalog — the single source of truth for how every permission
 * code is presented in the role editor and how it is introduced to existing
 * roles.
 *
 * - `group`  → stored as `feature_name`; the role editor groups (and sorts)
 *              by it, so "Order › Details › Products" sits next to the other
 *              "Order › …" groups. Keep it ≤ 50 characters.
 * - `label`  → stored as `permission`; say what the user can actually do.
 * - `grantFrom` → applied ONCE, the first time `pnpm sync:permissions` sees
 *              the code, so nobody loses access on deploy:
 *                "*"        every existing role gets it (use when the action
 *                           was open to everyone before it was gated)
 *                [codes]    roles holding any of these codes get it
 *              After that first sync, admins own the assignment.
 *
 *              Only for codes that are NEW to the role editor. A code that
 *              was already listed (even if nothing checked it) keeps the
 *              ticks admins gave it — never add grantFrom to those.
 *
 * Every code in PERMISSIONS (constants.ts) must have an entry here —
 * `catalog.check.ts` fails type-checking otherwise, and the sync script
 * refuses to run.
 *
 * This file must stay import-free and use only erasable TypeScript so the
 * plain-Node sync script can load it.
 */

export type PermissionGrantFrom = "*" | readonly string[];

export interface PermissionMeta {
  group: string;
  label: string;
  grantFrom?: PermissionGrantFrom;
}

const G = {
  DASHBOARD: "Dashboard",
  PRODUCT: "Product",
  PRODUCT_SETUP: "Product › Catalog Setup",
  ORDER_LIST: "Order › List & Visibility",
  ORDER_VIEW_STATUS: "Order › See Orders In Status",
  ORDER_BULK: "Order › List › Bulk Actions",
  ORDER_STATUS: "Order › Change Status To",
  ORDER_CREATE: "Order › Create",
  ORDER_DETAILS: "Order › Details",
  ORDER_DETAILS_PRODUCTS: "Order › Details › Products",
  ORDER_DETAILS_CUSTOMER: "Order › Details › Customer & Shipping",
  ORDER_DETAILS_NOTES: "Order › Details › Notes",
  ORDER_DETAILS_PAYMENTS: "Order › Details › Payments",
  ORDER_DETAILS_COURIER: "Order › Details › Courier",
  ORDER_COD: "Order › COD Change",
  ORDER_PRE_ORDER: "Order › Pre-Order",
  ORDER_RETURN_COLLECTION: "Order › Return Collection",
  ORDER_COURIER_PAYMENT: "Order › Courier Payment Validate",
  INCOMPLETE_ORDER: "Incomplete Order",
  POS: "POS",
  CUSTOMER: "Customer",
  FOLLOW_UPS: "Follow-ups",
  NOTIFICATIONS: "Notifications",
  PROMOTION: "Promotion",
  SPIN_AND_WIN: "Promotion › Spin & Win",
  CONTENT: "Content Management",
  INVENTORY: "Inventory",
  INVENTORY_PURCHASE: "Inventory › Purchase",
  SETTINGS: "Settings",
  REPORT: "Report",
  ACCOUNTS: "Accounts",
  SUPPORT: "Support",
  COMPLAINT: "Support › Complaints",
  COMPLAINT_TEAM: "Support › Complaint Teams",
  COMPLAINT_SLA: "Support › Complaint SLA",
  COMPLAINT_DASHBOARD: "Support › Complaint Dashboard",
  FCR: "Support › First Contact Resolution",
  USER_MANAGEMENT: "User Management",
  HR: "HR",
  AGENT_INCENTIVE: "Agent Incentive",
  APPOINTMENT: "Appointment",
  SECURITY_TOOLS: "Security & Tools",
  SYSTEM: "System",
} as const;

export const PERMISSION_CATALOG = {
  // ── Dashboard ────────────────────────────────────────────────────────────
  DASHBOARD_VIEW: { group: G.DASHBOARD, label: "View dashboard" },
  DASHBOARD_PROFIT: { group: G.DASHBOARD, label: "See profit figures" },
  DASHBOARD_GRAPH: { group: G.DASHBOARD, label: "See charts & graphs" },

  // ── Product ──────────────────────────────────────────────────────────────
  PRODUCT_VIEW: { group: G.PRODUCT, label: "View products" },
  PRODUCT_CREATE: { group: G.PRODUCT, label: "Create product" },
  PRODUCT_EDIT: {
    group: G.PRODUCT,
    label: "Edit product (incl. variants, combos, activate / deactivate)",
  },
  PRODUCT_PRINT_BARCODE: {
    group: G.PRODUCT,
    label: "Print product barcode",
    grantFrom: ["PRODUCT_EDIT"],
  },
  PRODUCT_DELETE: { group: G.PRODUCT, label: "Delete product" },
  CATEGORY_VIEW: { group: G.PRODUCT_SETUP, label: "Manage categories" },
  BRANDS_VIEW: { group: G.PRODUCT_SETUP, label: "Manage brands" },
  ATTRIBUTE_VIEW: { group: G.PRODUCT_SETUP, label: "Manage attributes" },
  HIGHLIGHT_VIEW: { group: G.PRODUCT_SETUP, label: "Manage highlight products" },

  // ── Order › List & Visibility ────────────────────────────────────────────
  ORDER_ALL: { group: G.ORDER_LIST, label: "Open order list" },
  ORDER_EVERYONE_ALL: {
    group: G.ORDER_LIST,
    label: "See everyone's orders (not only assigned)",
  },
  ORDER_HOLD_FOLLOWUPS: {
    group: G.ORDER_LIST,
    label: "See the Hold Follow Up tab",
  },

  // ── Order › See Orders In Status ─────────────────────────────────────────
  // New: every order was visible whatever its status, so roles that could
  // open the order list get them all on first sync. Untick to hide a status
  // — also from employees the orders are assigned to.
  ORDER_VIEW_STATUS_PENDING: {
    group: G.ORDER_VIEW_STATUS,
    label: "Pending",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_NOT_RESPONDING: {
    group: G.ORDER_VIEW_STATUS,
    label: "Not Responding",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_CONFIRMED: {
    group: G.ORDER_VIEW_STATUS,
    label: "Confirmed",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_PROCESSING: {
    group: G.ORDER_VIEW_STATUS,
    label: "Processing",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_IN_COURIER: {
    group: G.ORDER_VIEW_STATUS,
    label: "In Courier",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_DELIVERED: {
    group: G.ORDER_VIEW_STATUS,
    label: "Delivered",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_COMPLETED: {
    group: G.ORDER_VIEW_STATUS,
    label: "Completed",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_CANCELLED: {
    group: G.ORDER_VIEW_STATUS,
    label: "Cancelled",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_RETURNED: {
    group: G.ORDER_VIEW_STATUS,
    label: "Returned",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_PARTIALLY_RETURNED: {
    group: G.ORDER_VIEW_STATUS,
    label: "Partially Returned",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_PENDING_RETURN: {
    group: G.ORDER_VIEW_STATUS,
    label: "Pending Return",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_HOLD: {
    group: G.ORDER_VIEW_STATUS,
    label: "Hold (incl. Hold Follow Up tab)",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_DAMAGED: {
    group: G.ORDER_VIEW_STATUS,
    label: "Damaged",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_HAND_DELIVERY: {
    group: G.ORDER_VIEW_STATUS,
    label: "Hand Delivery",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_HAND_DELIVERY_COMPLETED: {
    group: G.ORDER_VIEW_STATUS,
    label: "Hand Delivery Completed",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_OTHER: {
    group: G.ORDER_VIEW_STATUS,
    label: "Other",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_IN_COMPLETE: {
    group: G.ORDER_VIEW_STATUS,
    label: "Incomplete",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_FAILED: {
    group: G.ORDER_VIEW_STATUS,
    label: "Failed",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_COD_CHANGED: {
    group: G.ORDER_VIEW_STATUS,
    label: "COD Changed",
    grantFrom: ["ORDER_ALL"],
  },
  ORDER_VIEW_STATUS_CUSTOM: {
    group: G.ORDER_VIEW_STATUS,
    label: "Custom statuses (created in Settings › Order Statuses)",
    grantFrom: ["ORDER_ALL"],
  },

  // ── Order › List › Bulk Actions ──────────────────────────────────────────
  UPDATE_STATUS: {
    group: G.ORDER_BULK,
    label: "Bulk update status (target status needs its own permission)",
  },
  ORDER_IVR_CALL: {
    group: G.ORDER_BULK,
    label: "Send IVR call to selected customers",
    // Was gated by SETTINGS_GENERAL before it had its own permission.
    grantFrom: ["SETTINGS_GENERAL"],
  },
  PRINT_SELECTED: {
    group: G.ORDER_BULK,
    label: "Print invoices (list & order details)",
  },
  PRINT_BARCODE: { group: G.ORDER_BULK, label: "Print barcodes" },
  ORDER_BULK_COURIER_SUBMISSION: {
    group: G.ORDER_BULK,
    label: "Bulk send to courier & unlink courier",
  },
  ORDER_COURIER_STATUS_SYNC: { group: G.ORDER_BULK, label: "Sync courier status" },
  ORDER_TRANSFER: { group: G.ORDER_BULK, label: "Transfer orders to employee" },
  EXPORT_ORDER_DATA: { group: G.ORDER_BULK, label: "Export orders" },
  ORDER_SEND_SMS: { group: G.ORDER_BULK, label: "Send SMS to customers" },

  // ── Order › Change Status To ─────────────────────────────────────────────
  UPDATE_STATUS_SINGLE: {
    group: G.ORDER_STATUS,
    label:
      "Change status on order details — the statuses below decide which targets (single & bulk)",
  },
  ORDER_PENDING: { group: G.ORDER_STATUS, label: "Pending" },
  ORDER_PROCESSING: { group: G.ORDER_STATUS, label: "Processing" },
  ORDER_CONFIRMED: { group: G.ORDER_STATUS, label: "Confirmed" },
  ORDER_HOLD: { group: G.ORDER_STATUS, label: "Hold" },
  ORDER_CANCELED: { group: G.ORDER_STATUS, label: "Cancelled" },
  ORDER_NOT_RESPONDING: { group: G.ORDER_STATUS, label: "Not Responding" },
  ORDER_IN_COURIER: { group: G.ORDER_STATUS, label: "In Courier" },
  ORDER_DELIVERED: { group: G.ORDER_STATUS, label: "Delivered" },
  ORDER_COMPLETED: { group: G.ORDER_STATUS, label: "Completed" },
  ORDER_RETURNED: { group: G.ORDER_STATUS, label: "Returned" },
  ORDER_PENDING_RETURN: { group: G.ORDER_STATUS, label: "Pending Return" },
  ORDER_HAND_DELIVERY: { group: G.ORDER_STATUS, label: "Hand Delivery" },
  ORDER_HAND_DELIVERY_COMPLETED: {
    group: G.ORDER_STATUS,
    label: "Hand Delivery Completed",
  },
  ORDER_DAMAGE: { group: G.ORDER_STATUS, label: "Damaged" },
  ORDER_FAILED: { group: G.ORDER_STATUS, label: "Failed" },
  ORDER_OTHERS: { group: G.ORDER_STATUS, label: "Other" },

  // ── Order › Create ───────────────────────────────────────────────────────
  ORDER_CREATE: { group: G.ORDER_CREATE, label: "Create order" },
  ORDER_DISCOUNT_OPTION: {
    group: G.ORDER_CREATE,
    label: "Give discount (order-level and per product)",
  },
  ORDER_COMPLETED_FROM_CREATE_PAGE: {
    group: G.ORDER_CREATE,
    label: "Create directly as Completed (also needs the Completed status)",
  },
  ORDER_CUSTOMER_PRODUCT_PRICE: {
    group: G.ORDER_CREATE,
    label: "Change a product's price (otherwise the list price is used)",
  },
  ORDER_ALLOW_CUSTOM_DATE: { group: G.ORDER_CREATE, label: "Set custom order date" },

  // ── Order › Details ──────────────────────────────────────────────────────
  ORDER_EDIT: {
    group: G.ORDER_DETAILS,
    label: "Edit pricing (shipping charge, discount, advance)",
  },
  ORDER_VIEW_ACTIVITY: {
    group: G.ORDER_DETAILS,
    label: "See employee activity log",
    grantFrom: "*",
  },
  ORDER_COMPLETED_ADD_RETURN: {
    group: G.ORDER_DETAILS,
    label: "Add return on completed order",
  },

  // ── Order › Details › Products ───────────────────────────────────────────
  ORDER_PRODUCT_ADD: {
    group: G.ORDER_DETAILS_PRODUCTS,
    label: "Add product",
    grantFrom: "*",
  },
  ORDER_PRODUCT_EDIT: {
    group: G.ORDER_DETAILS_PRODUCTS,
    label: "Edit product price / quantity / discount",
    grantFrom: "*",
  },
  ORDER_DELETE_PRODUCT: {
    group: G.ORDER_DETAILS_PRODUCTS,
    label: "Remove product",
  },
  ORDER_PRODUCT_RETURN: {
    group: G.ORDER_DETAILS_PRODUCTS,
    label: "Return product",
    grantFrom: "*",
  },
  ORDER_PRODUCT_FOLLOWUP: {
    group: G.ORDER_DETAILS_PRODUCTS,
    label: "Schedule product follow-up",
    grantFrom: "*",
  },

  // ── Order › Details › Customer & Shipping ────────────────────────────────
  ORDER_EDIT_CUSTOMER_INFO: {
    group: G.ORDER_DETAILS_CUSTOMER,
    label: "Edit customer & shipping info",
    grantFrom: "*",
  },
  ORDER_EDIT_TAGS_SOURCE: {
    group: G.ORDER_DETAILS_CUSTOMER,
    label: "Change order tag, customer tag & source",
    grantFrom: "*",
  },
  ORDER_CALL_CUSTOMER: {
    group: G.ORDER_DETAILS_CUSTOMER,
    label: "Call customer",
    grantFrom: "*",
  },
  ORDER_COPY_INFORMATION: {
    group: G.ORDER_DETAILS_CUSTOMER,
    label: "Copy phone / address / invoice",
  },

  // ── Order › Details › Notes ──────────────────────────────────────────────
  ORDER_NOTE_ADD: {
    group: G.ORDER_DETAILS_NOTES,
    label: "Add order note",
    grantFrom: "*",
  },
  ORDER_STAFF_NOTE_ADD: {
    group: G.ORDER_DETAILS_NOTES,
    label: "Add staff note",
    grantFrom: "*",
  },
  ORDER_PACKING_NOTE_ADD: {
    group: G.ORDER_DETAILS_NOTES,
    label: "Add packing note",
    grantFrom: "*",
  },
  ORDER_CUSTOMER_FEEDBACK_ADD: {
    group: G.ORDER_DETAILS_NOTES,
    label: "Add customer feedback",
    grantFrom: "*",
  },
  ORDER_DELETE_NOTE: {
    group: G.ORDER_DETAILS_NOTES,
    label: "Delete notes & feedback",
  },

  // ── Order › Details › Payments ───────────────────────────────────────────
  ORDER_PAYMENTS: {
    group: G.ORDER_DETAILS_PAYMENTS,
    label: "See payment history",
  },
  ADD_PAYMENT: { group: G.ORDER_DETAILS_PAYMENTS, label: "Add payment" },
  ORDER_PAYMENT_EDIT: {
    group: G.ORDER_DETAILS_PAYMENTS,
    label: "Edit payment",
    grantFrom: ["ADD_PAYMENT"],
  },
  ORDER_PAYMENT_DELETE: {
    group: G.ORDER_DETAILS_PAYMENTS,
    label: "Delete payment",
    grantFrom: ["ADD_PAYMENT"],
  },

  // ── Order › Details › Courier ────────────────────────────────────────────
  ORDER_SEND_TO_COURIER: {
    group: G.ORDER_DETAILS_COURIER,
    label: "Send order to Steadfast / Pathao",
    grantFrom: "*",
  },

  // ── Order › other pages ──────────────────────────────────────────────────
  ORDER_COD_CHANGED: {
    group: G.ORDER_COD,
    label: "COD change page & set status COD Changed",
  },
  APPROVED_COD_CHANGED: { group: G.ORDER_COD, label: "Approve COD change" },
  ORDER_DISCOUNT_REQUESTS: { group: G.ORDER_COD, label: "Discount requests" },
  ORDER_PRE_ORDER: { group: G.ORDER_PRE_ORDER, label: "Open & create pre-orders" },
  ORDER_EVERYONE_PRE_ORDER: {
    group: G.ORDER_PRE_ORDER,
    label: "See everyone's pre-orders",
  },
  ORDER_DELETE_PRE_ORDER: { group: G.ORDER_PRE_ORDER, label: "Delete pre-order" },
  ORDER_CANCEL_PRE_ORDER: { group: G.ORDER_PRE_ORDER, label: "Cancel pre-order" },
  ORDER_RETURN_COLLECTION: {
    group: G.ORDER_RETURN_COLLECTION,
    label: "Open return collection",
  },
  COURIER_PAYMENT_VALIDATE_VIEW: {
    group: G.ORDER_COURIER_PAYMENT,
    label: "Validate courier payment file",
  },
  COURIER_PAYMENT_VALIDATE_EXPORT: {
    group: G.ORDER_COURIER_PAYMENT,
    label: "Download validation result",
  },
  ORDER_POS: { group: G.POS, label: "Use POS & sessions" },

  // ── Incomplete Order ─────────────────────────────────────────────────────
  // Codes with grantFrom were never seeded before, so no role could hold them
  // (the confirm/delete gates had been commented out for that reason).
  INCOMPLETE_ORDER_VIEW: { group: G.INCOMPLETE_ORDER, label: "Open incomplete orders" },
  INCOMPLETE_ORDER_VIEW_ALL: {
    group: G.INCOMPLETE_ORDER,
    label: "See everyone's incomplete orders",
  },
  INCOMPLETE_ORDER_SINGLE_VIEW: {
    group: G.INCOMPLETE_ORDER,
    label: "View order details (row menu)",
    grantFrom: ["INCOMPLETE_ORDER_VIEW"],
  },
  INCOMPLETE_ORDER_CALL_CUSTOMER: {
    group: G.INCOMPLETE_ORDER,
    label: "Call customer",
    grantFrom: ["INCOMPLETE_ORDER_VIEW"],
  },
  INCOMPLETE_ORDER_SEND_SMS_AND_WHATSAPP: {
    group: G.INCOMPLETE_ORDER,
    label: "Send SMS / WhatsApp",
    grantFrom: ["INCOMPLETE_ORDER_VIEW"],
  },
  INCOMPLETE_CONFIRM_ORDER: {
    group: G.INCOMPLETE_ORDER,
    label: "Confirm into a real order (single & bulk)",
    grantFrom: ["INCOMPLETE_ORDER_VIEW"],
  },
  INCOMPLETE_ORDER_HOLD: {
    group: G.INCOMPLETE_ORDER,
    label: "Put on hold (single & bulk)",
    grantFrom: ["INCOMPLETE_ORDER_VIEW"],
  },
  INCOMPLETE_ORDER_NOT_RESPOND: {
    group: G.INCOMPLETE_ORDER,
    label: "Mark not responding (single & bulk)",
    grantFrom: ["INCOMPLETE_ORDER_VIEW"],
  },
  INCOMPLETE_DELETE_ORDER: {
    group: G.INCOMPLETE_ORDER,
    label: "Cancel / mark deleted (single & bulk)",
    grantFrom: ["INCOMPLETE_ORDER_VIEW"],
  },
  INCOMPLETE_ORDER_DELETE_SELECTED: {
    group: G.INCOMPLETE_ORDER,
    label: "Permanently delete selected",
    grantFrom: ["INCOMPLETE_ORDER_VIEW"],
  },
  INCOMPLETE_NOTE_VIEW: { group: G.INCOMPLETE_ORDER, label: "See notes" },
  INCOMPLETE_CREATE_NOTE: { group: G.INCOMPLETE_ORDER, label: "Add note" },
  INCOMPLETE_ASSIGN_TO_EMPLOYEE: {
    group: G.INCOMPLETE_ORDER,
    label: "Assign / transfer to employee",
  },
  INCOMPLETE_SEARCH_BY_EMPLOYEE: {
    group: G.INCOMPLETE_ORDER,
    label: "Filter by employee",
  },
  INCOMPLETE_ORDER_EXPORT: { group: G.INCOMPLETE_ORDER, label: "Export" },

  // ── Customer ─────────────────────────────────────────────────────────────
  CUSTOMER_VIEW: { group: G.CUSTOMER, label: "Open customer list" },
  // New codes split out of CUSTOMER_VIEW, which used to allow all of this
  CUSTOMER_CREATE: {
    group: G.CUSTOMER,
    label: "Add customer",
    grantFrom: ["CUSTOMER_VIEW"],
  },
  CUSTOMER_EDIT: {
    group: G.CUSTOMER,
    label: "Edit customer (incl. notes)",
    grantFrom: ["CUSTOMER_VIEW"],
  },
  CUSTOMER_EXPORT: {
    group: G.CUSTOMER,
    label: "Export customers",
    grantFrom: ["CUSTOMER_VIEW"],
  },
  CUSTOMER_CONTACT: {
    group: G.CUSTOMER,
    label: "Call / WhatsApp / copy phone",
    grantFrom: ["CUSTOMER_VIEW"],
  },
  // Already in the role editor before it was enforced: current ticks apply
  CUSTOMER_DELETE: { group: G.CUSTOMER, label: "Delete customer" },
  CUSTOMER_FOLLOWUPS: { group: G.CUSTOMER, label: "Customer follow-ups" },
  CUSTOMER_EVERYONE_FOLLOWUPS: {
    group: G.CUSTOMER,
    label: "See everyone's customer follow-ups",
  },
  BLOCK_CUSTOMER_VIEW: {
    group: G.CUSTOMER,
    label: "Blocked customers — view, block & unblock",
  },
  WHITE_LIST_CUSTOMER_VIEW: {
    group: G.CUSTOMER,
    label: "Whitelisted customers — view & manage",
  },
  FOLLOW_UPS: { group: G.FOLLOW_UPS, label: "Open follow-ups" },

  // ── Notifications ────────────────────────────────────────────────────────
  NOTIFICATIONS_VIEW: { group: G.NOTIFICATIONS, label: "See notifications" },
  NOTIFICATIONS_STEADFAST: {
    group: G.NOTIFICATIONS,
    label: "See Steadfast notifications",
  },

  // ── Promotion ────────────────────────────────────────────────────────────
  COUPONS_VIEW: { group: G.PROMOTION, label: "Manage coupons" },
  CAMPAIGN_MANAGE: { group: G.PROMOTION, label: "Manage campaigns" },
  COLLECTION_MANAGE: { group: G.PROMOTION, label: "Manage collections" },
  SPIN_AND_WIN_VIEW: { group: G.SPIN_AND_WIN, label: "Open Spin & Win" },
  SPIN_AND_WIN_MANAGE: { group: G.SPIN_AND_WIN, label: "Manage campaigns & prizes" },
  SPIN_AND_WIN_VIEW_REWARDS: { group: G.SPIN_AND_WIN, label: "See rewards" },

  // ── Content ──────────────────────────────────────────────────────────────
  CONTENT_MANAGEMENT_MANAGE: {
    group: G.CONTENT,
    label: "Manage hero, navbar, pages & links",
  },

  // ── Inventory ────────────────────────────────────────────────────────────
  PURCHASE_CREATE_VIEW: { group: G.INVENTORY_PURCHASE, label: "View & create purchases" },
  PURCHASE_EDIT: { group: G.INVENTORY_PURCHASE, label: "Edit purchase" },
  PURCHASE_DELETE: { group: G.INVENTORY_PURCHASE, label: "Delete purchase" },
  PURCHASE_RETURN: { group: G.INVENTORY_PURCHASE, label: "Purchase returns" },
  SUPPLIER_ADD: { group: G.INVENTORY, label: "Manage suppliers" },
  MANUFACTURE_VIEW: { group: G.INVENTORY, label: "Manufacture" },
  MIXER_VIEW: { group: G.INVENTORY, label: "Mixer" },
  STOCK_ADJUSTMENT_VIEW: { group: G.INVENTORY, label: "Stock adjustment" },

  // ── Settings ─────────────────────────────────────────────────────────────
  SETTINGS_GENERAL: { group: G.SETTINGS, label: "General settings" },
  SETTINGS_ORDER_STATUS: { group: G.SETTINGS, label: "Order statuses" },
  SETTINGS_COURIER: { group: G.SETTINGS, label: "Courier / shipping" },
  SETTINGS_COURIER_FRAUD: { group: G.SETTINGS, label: "Courier fraud-check accounts" },
  SETTINGS_SMS: { group: G.SETTINGS, label: "SMS" },
  SETTINGS_BULK_SMS: { group: G.SETTINGS, label: "Bulk SMS" },
  SETTINGS_EMAIL: { group: G.SETTINGS, label: "Email" },
  SETTINGS_ORDER_LIMITER: { group: G.SETTINGS, label: "Order limiter" },
  SETTINGS_ORDER_AUTO_ASSIGN: { group: G.SETTINGS, label: "Order auto-assign" },
  SETTINGS_IMPORT: { group: G.SETTINGS, label: "Import" },
  SETTINGS_GATEWAY: { group: G.SETTINGS, label: "Payment gateways" },
  SETTINGS_INVOICE: { group: G.SETTINGS, label: "Invoice" },
  SETTINGS_SITE: { group: G.SETTINGS, label: "Site" },

  // ── Report ───────────────────────────────────────────────────────────────
  REPORT_SUMMARY: { group: G.REPORT, label: "Summary" },
  REPORT_COURIER: { group: G.REPORT, label: "Courier" },
  REPORT_ORDERS: { group: G.REPORT, label: "Orders" },
  REPORT_REPEAT_CUSTOMERS: { group: G.REPORT, label: "Repeat customers" },
  REPORT_PRODUCTS: { group: G.REPORT, label: "Products" },
  REPORT_POS: { group: G.REPORT, label: "POS" },
  REPORT_PRODUCT_DAILY_SALES: { group: G.REPORT, label: "Product daily sales" },
  REPORT_TOP_RETURN_PRODUCTS: { group: G.REPORT, label: "Top returned products" },
  REPORT_TOP_PURCHASED_PRODUCTS: { group: G.REPORT, label: "Top purchased products" },
  REPORT_LOGIN_HISTORIES: { group: G.REPORT, label: "Login histories" },
  REPORT_EMPLOYEE_ACTIVITY: {
    group: G.REPORT,
    label: "Employee activity, day logs & performance",
  },
  REPORT_ORDERS_BY_EMPLOYEE: { group: G.REPORT, label: "Orders by employee" },

  // ── Accounts ─────────────────────────────────────────────────────────────
  DAILY_LOSS_PROFIT_VIEW: { group: G.ACCOUNTS, label: "Daily profit / loss" },
  LOSS_PROFIT_CALCULATED_VALUE: {
    group: G.ACCOUNTS,
    label: "See calculated profit / loss values",
  },
  OTHER_EXPENSE_VIEW: { group: G.ACCOUNTS, label: "Expenses" },
  OTHER_INCOMES_VIEW: { group: G.ACCOUNTS, label: "Incomes & cash in hand" },
  BILLING_VIEW: { group: G.ACCOUNTS, label: "Billing" },

  // ── Support ──────────────────────────────────────────────────────────────
  SUPPORT_MANAGE: { group: G.SUPPORT, label: "Support tickets & categories" },
  COMPLAINT_VIEW: { group: G.COMPLAINT, label: "Open complaints" },
  COMPLAINT_VIEW_OWN: { group: G.COMPLAINT, label: "See own assigned complaints" },
  COMPLAINT_VIEW_ALL: { group: G.COMPLAINT, label: "See all complaints" },
  COMPLAINT_CREATE: { group: G.COMPLAINT, label: "Create complaint" },
  COMPLAINT_EDIT: { group: G.COMPLAINT, label: "Edit complaint" },
  COMPLAINT_DELETE: { group: G.COMPLAINT, label: "Delete complaint" },
  COMPLAINT_BULK_DELETE: { group: G.COMPLAINT, label: "Bulk delete complaints" },
  COMPLAINT_RESOLVE: { group: G.COMPLAINT, label: "Resolve" },
  COMPLAINT_CLOSE: { group: G.COMPLAINT, label: "Close" },
  COMPLAINT_ASSIGN: { group: G.COMPLAINT, label: "Assign" },
  COMPLAINT_REASSIGN: { group: G.COMPLAINT, label: "Reassign" },
  COMPLAINT_ESCALATE: { group: G.COMPLAINT, label: "Escalate" },
  COMPLAINT_COMMUNICATE: { group: G.COMPLAINT, label: "Reply to customer" },
  COMPLAINT_VIEW_COMMUNICATIONS: { group: G.COMPLAINT, label: "See communications" },
  COMPLAINT_VIEW_CUSTOMER_HISTORY: {
    group: G.COMPLAINT,
    label: "See customer complaint history",
  },
  COMPLAINT_EXPORT: { group: G.COMPLAINT, label: "Export" },
  COMPLAINT_VIEW_REPORTS: { group: G.COMPLAINT, label: "See reports" },
  COMPLAINT_TEAM_VIEW: { group: G.COMPLAINT_TEAM, label: "View teams" },
  COMPLAINT_TEAM_CREATE: { group: G.COMPLAINT_TEAM, label: "Create team" },
  COMPLAINT_TEAM_EDIT: { group: G.COMPLAINT_TEAM, label: "Edit team" },
  COMPLAINT_TEAM_DELETE: { group: G.COMPLAINT_TEAM, label: "Delete team" },
  COMPLAINT_TEAM_VIEW_MEMBERS: { group: G.COMPLAINT_TEAM, label: "See members" },
  COMPLAINT_TEAM_ADD_MEMBERS: { group: G.COMPLAINT_TEAM, label: "Add members" },
  COMPLAINT_TEAM_REMOVE_MEMBERS: { group: G.COMPLAINT_TEAM, label: "Remove members" },
  COMPLAINT_TEAM_VIEW_PERFORMANCE: { group: G.COMPLAINT_TEAM, label: "See performance" },
  COMPLAINT_SLA_VIEW_CONFIG: { group: G.COMPLAINT_SLA, label: "View SLA config" },
  COMPLAINT_SLA_MANAGE_CONFIG: { group: G.COMPLAINT_SLA, label: "Manage SLA config" },
  COMPLAINT_SLA_VIEW_BREACHES: { group: G.COMPLAINT_SLA, label: "See SLA breaches" },
  COMPLAINT_SLA_VIEW_WARNINGS: { group: G.COMPLAINT_SLA, label: "See SLA warnings" },
  COMPLAINT_DASHBOARD_VIEW: { group: G.COMPLAINT_DASHBOARD, label: "Open dashboard" },
  COMPLAINT_DASHBOARD_VIEW_ANALYTICS: {
    group: G.COMPLAINT_DASHBOARD,
    label: "See analytics",
  },
  COMPLAINT_DASHBOARD_VIEW_PERFORMANCE: {
    group: G.COMPLAINT_DASHBOARD,
    label: "See performance",
  },
  FCR_VIEW: { group: G.FCR, label: "View" },
  FCR_CREATE: { group: G.FCR, label: "Create" },
  FCR_QUICK_RESOLVE: { group: G.FCR, label: "Quick resolve" },
  FCR_CONVERT_TO_COMPLAINT: { group: G.FCR, label: "Convert to complaint" },
  FCR_DELETE: { group: G.FCR, label: "Delete" },
  FCR_VIEW_STATISTICS: { group: G.FCR, label: "See statistics" },

  // ── User Management ──────────────────────────────────────────────────────
  ADMIN_MANAGE: { group: G.USER_MANAGEMENT, label: "Manage admins / employees" },
  ADMIN_ANALYTICS: { group: G.USER_MANAGEMENT, label: "See admin activity analytics" },
  ADMIN_ORDER_DISTRIBUTION_SWITCH: {
    group: G.USER_MANAGEMENT,
    label: "Toggle order distribution for employee",
  },
  ROLE_PERMISSION_VIEW: { group: G.USER_MANAGEMENT, label: "Manage roles & permissions" },
  EMPLOYEE_REQUEST_VIEW: { group: G.USER_MANAGEMENT, label: "See employee requests" },
  EMPLOYEE_REQUEST_APPROVE: {
    group: G.USER_MANAGEMENT,
    label: "Approve employee request",
  },
  EMPLOYEE_REQUEST_DELETE: { group: G.USER_MANAGEMENT, label: "Delete employee request" },

  // ── HR ───────────────────────────────────────────────────────────────────
  HR_ATTENDANCE: { group: G.HR, label: "Attendance (everyone)" },
  HR_OWN_SESSION: { group: G.HR, label: "My attendance" },
  HR_SETTINGS: { group: G.HR, label: "HR settings" },

  // ── Agent Incentive ──────────────────────────────────────────────────────
  AGENT_INCENTIVE_VIEW_DASHBOARD: { group: G.AGENT_INCENTIVE, label: "Open dashboard" },
  AGENT_INCENTIVE_VIEW_REPORTS: { group: G.AGENT_INCENTIVE, label: "See reports" },
  AGENT_INCENTIVE_GENERATE_REPORT: { group: G.AGENT_INCENTIVE, label: "Generate report" },
  AGENT_INCENTIVE_VIEW_SETTINGS: { group: G.AGENT_INCENTIVE, label: "See settings" },
  AGENT_INCENTIVE_MANAGE_CONFIG: { group: G.AGENT_INCENTIVE, label: "Manage config" },
  AGENT_INCENTIVE_ASSIGN_ROLE: { group: G.AGENT_INCENTIVE, label: "Assign role" },
  AGENT_INCENTIVE_VIEW_ROLE_HISTORY: {
    group: G.AGENT_INCENTIVE,
    label: "See role history",
  },

  // ── Appointment ──────────────────────────────────────────────────────────
  APPOINTMENT_VIEW: { group: G.APPOINTMENT, label: "View appointments" },
  APPOINTMENT_CREATE: { group: G.APPOINTMENT, label: "Create appointment" },
  APPOINTMENT_DELETE: { group: G.APPOINTMENT, label: "Delete appointment" },
  APPOINTMENT_EXPORT: { group: G.APPOINTMENT, label: "Export" },
  APPOINTMENT_SETTINGS: { group: G.APPOINTMENT, label: "Settings" },

  // ── Security & Tools ─────────────────────────────────────────────────────
  OTHERS_IP_MOBILE_BLOCKED: { group: G.SECURITY_TOOLS, label: "IP / mobile block list" },
  OTHERS_MOBILE_LOGIN_CONTROL: {
    group: G.SECURITY_TOOLS,
    label: "Mobile login control",
  },
  OTHERS_FRAUD_CHECKER: { group: G.SECURITY_TOOLS, label: "Fraud checker" },
  OTHERS_DATA_EXPORT: { group: G.SECURITY_TOOLS, label: "Data export" },
  OTHERS_DASHBOARD_GRAPH: {
    group: G.SECURITY_TOOLS,
    label: "(deprecated) Dashboard graph",
  },
  OTHERS_DASHBOARD_PROFIT: {
    group: G.SECURITY_TOOLS,
    label: "(deprecated) Dashboard profit",
  },

  // ── System ───────────────────────────────────────────────────────────────
  RECYCLE_BIN_VIEW: { group: G.SYSTEM, label: "Recycle bin" },
} as const satisfies Record<string, PermissionMeta>;

export type CatalogCode = keyof typeof PERMISSION_CATALOG;
