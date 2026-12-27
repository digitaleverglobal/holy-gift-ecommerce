import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { MenuItem } from "@/types/sidebar";

export const menuData: MenuItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "LayoutDashboard",
    href: "/admin/dashboard",
    permission: PERMISSIONS.DASHBOARD.VIEW,
    isActive: true,
  },
  {
    id: "pos",
    label: "POS",
    icon: "Printer",
    href: "/admin/pos",
    permission: PERMISSIONS.ORDER.POS,
  },
  {
    id: "order-management",
    label: "Order Management",
    icon: "ShoppingCart",
    children: [
      {
        id: "order-create",
        permission: PERMISSIONS.ORDER.CREATE,
        label: "Create Order",
        href: "/admin/order-management/create",
      },
      {
        permission: PERMISSIONS.ORDER.ALL,
        id: "order-management",
        label: "All Orders",
        href: `/admin/order-management?from=${
          new Date(new Date().setDate(new Date().getDate() - 30))
            .toISOString()
            .split("T")[0]
        }+00%3A00%3A00&to=${
          new Date().toISOString().split("T")[0]
        }+23%3A59%3A59&page=1`,
      },
      {
        permission: PERMISSIONS.INCOMPLETE_ORDER.VIEW,
        id: "incomplete-orders",
        label: "Incomplete Orders",
        href: "/admin/order-management/orders/incomplete-orders",
      },
      {
        permission: PERMISSIONS.ORDER.COD_CHANGED,
        id: "cod-change",
        label: "COD Change",
        href: "/admin/order-management/cod-change",
      },
      {
        permission: PERMISSIONS.ORDER.RETURN_COLLECTION,
        id: "return-collection",
        label: "Return Collection",
        href: "/admin/order-management/return-collection",
      },
      {
        permission: PERMISSIONS.SETTINGS.ORDER_AUTO_ASSIGN,
        id: "order-auto-assign",
        label: "Auto Assign",
        href: "/admin/order-management/auto-assign",
      },
      {
        permission: PERMISSIONS.COURIER_PAYMENT_VALIDATE.VIEW,
        id: "courier-payment-validate",
        label: "Courier Payment Validate",
        href: "/admin/order-management/courier-payment-validate",
      },
    ],
  },
  {
    id: "pre-order",
    label: "Pre-Order",
    icon: "ScrollText",
    href: "/admin/pre-orders",
    permission: PERMISSIONS.ORDER.PRE_ORDER,
  },
  {
    id: "follow-ups",
    label: "Follow Ups",
    icon: "Calendar",
    href: "/admin/followups",
    permission: PERMISSIONS.FOLLOW_UPS.FOLLOW_UPS,
  },
  {
    id: "appointments",
    label: "Appointments",
    icon: "CalendarDays",
    href: "/admin/appointments",
    permission: PERMISSIONS.APPOINTMENT.VIEW,
  },
  {
    id: "product-management",
    label: "Product Management",
    icon: "PackageOpen",
    children: [
      {
        id: "categories",
        label: "Categories",
        href: "/admin/product-management/categories",
        permission: PERMISSIONS.CATEGORY.VIEW,
      },
      {
        id: "brands",
        label: "Brands",
        href: "/admin/product-management/brands",
        permission: PERMISSIONS.BRANDS.VIEW,
      },
      {
        id: "product-attributes",
        label: "Attributes",
        href: "/admin/product-management/attributes",
        permission: PERMISSIONS.ATTRIBUTE.VIEW,
      },

      // {
      //   id: "products",
      //   label: "Products",
      //   children: [
      {
        id: "all-products",
        label: "All Products",
        href: "/admin/product-management/products/all",
        permission: PERMISSIONS.PRODUCT.VIEW,
      },
      {
        id: "add-product",
        label: "Add Product",
        href: "/admin/product-management/products/add",
        permission: PERMISSIONS.PRODUCT.CREATE,
      },
      //   ],
      // },
      {
        id: "highlight-products",
        label: "Highlight Products",
        href: "/admin/product-management/highlight-products",
        permission: PERMISSIONS.HIGHLIGHT.VIEW,
      },
    ],
  },
  {
    id: "inventory-management",
    label: "Inventory ",
    icon: "Package",
    children: [
      {
        id: "suppliers",
        label: "Suppliers",
        href: "/admin/inventory/suppliers",
        permission: PERMISSIONS.SUPPLIER.ADD,
      },
      {
        id: "stock-adjustment",
        label: "Stock Adjustment",
        href: "/admin/inventory/stock-adjustment",
        permission: PERMISSIONS.STOCK_ADJUSTMENT.VIEW,
      },
      {
        id: "purchase",
        label: "Purchase",
        href: "/admin/inventory/purchase",
        permission: PERMISSIONS.PURCHASE.CREATE_VIEW,
      },

      {
        id: "manufacture",
        label: "Manufacture",
        href: "/admin/inventory/manufacture",
        permission: PERMISSIONS.MANUFACTURE.VIEW,
      },
      {
        id: "return-purchase",
        label: "Return Purchase",
        href: "/admin/inventory/return-purchase",
        permission: PERMISSIONS.PURCHASE.RETURN,
      },
    ],
  },
  {
    id: "customer-management",
    label: "Customer Management",
    icon: "UserCircle",
    children: [
      {
        id: "customers",
        label: "Customers",
        href: "/admin/customer-management/customers",
        permission: PERMISSIONS.CUSTOMER.VIEW,
      },
      {
        id: "blocked-customers",
        label: "Blocked Customers",
        href: "/admin/customer-management/blocked-customers",
        permission: PERMISSIONS.ORDER.BLOCK_CUSTOMER_VIEW,
      },
      {
        id: "whitelisted-customer",
        label: "Whitelisted Customers",
        href: "/admin/customer-management/whitelisted-customer",
        permission: PERMISSIONS.ORDER.WHITE_LIST_CUSTOMER_VIEW,
      },
    ],
  },
  {
    id: "employee-management",
    label: "Employee Management",
    icon: "Users",
    children: [
      {
        id: "admins",
        label: "Admins",
        href: "/admin/user-management/admins",
        permission: PERMISSIONS.ADMIN.MANAGE,
      },
      {
        id: "employee-requests",
        label: "Employee Requests",
        href: "/admin/user-management/employee-requests",
        permission: PERMISSIONS.EMPLOYEE_REQUEST.VIEW,
      },
      {
        id: "roles-permissions",
        label: "Roles & Permissions",
        href: "/admin/user-management/roles-permissions",
        permission: PERMISSIONS.ROLE_PERMISSION.VIEW,
      },
    ],
  },
  {
    id: "hr-management",
    label: "Attendance Management",
    icon: "Clock",
    children: [
      {
        id: "my-attendance",
        label: "My Attendance",
        href: "/admin/hr/my-attendance",
        permission: PERMISSIONS.HR.OWN_SESSION,
      },
      {
        id: "hr-attendance",
        label: "Attendance",
        href: "/admin/hr/attendance",
        permission: PERMISSIONS.HR.ATTENDANCE,
      },
      {
        id: "hr-settings",
        label: "HR Settings",
        href: "/admin/hr/settings",
        permission: PERMISSIONS.HR.SETTINGS,
      },
    ],
  },
  {
    id: "agent-incentive",
    label: "Agent Incentive",
    icon: "Award",
    children: [
      {
        id: "agent-reports",
        label: "Reports",
        href: "/admin/agent-incentive/reports",
        permission: PERMISSIONS.AGENT_INCENTIVE.VIEW_REPORTS,
      },
      {
        id: "agent-settings",
        label: "Settings",
        href: "/admin/agent-incentive/settings",
        permission: PERMISSIONS.AGENT_INCENTIVE.VIEW_SETTINGS,
      },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: "BarChart",
    children: [
      {
        id: "products-report",
        label: "Products Report",
        href: "/admin/reports/products",
        permission: PERMISSIONS.REPORT.PRODUCTS,
      },
      {
        id: "employee-activities",
        label: "Employee Activities",
        href: "/admin/reports/employee-activities",
        permission: PERMISSIONS.REPORT.EMPLOYEE_ACTIVITY,
      },
      {
        id: "employee-performance",
        label: "Employee Performance",
        href: "/admin/reports/employee-performance",
        permission: PERMISSIONS.REPORT.EMPLOYEE_ACTIVITY,
      },
      {
        id: "summary",
        label: "Summary",
        href: "/admin/reports/summary",
        permission: PERMISSIONS.OTHER_INCOMES.VIEW,
      },
    ],
  },
  {
    id: "promotion-management",
    label: "Promotion Management",
    icon: "Gift",
    children: [
      {
        id: "coupons",
        label: "Coupons",
        href: "/admin/promotion-management/coupons",
        permission: PERMISSIONS.COUPONS.VIEW,
      },
      {
        id: "campaign",
        label: "Campaign",
        href: "/admin/promotion-management/campaign/campaign-list",
        permission: PERMISSIONS.CAMPAIGN.MANAGE,
      },
      {
        id: "spin-and-win",
        label: "Spin & Win",
        href: "/admin/promotion-management/spin-and-win",
        permission: PERMISSIONS.SPIN_AND_WIN.VIEW,
      },
      // {
      //   id: "collection",
      //   label: "Collection",
      //   href: "/admin/promotion-management/collection/collection-list",
      //   permission: PERMISSIONS.COLLECTION.MANAGE,
      // },
    ],
  },
  {
    id: "cashbook",
    label: "Cashbook",
    icon: "Wallet",
    children: [
      {
        id: "cash-in-hand",
        label: "Cash In Hand",
        href: "/admin/cashbook/cash-in-hand",
        permission: PERMISSIONS.OTHER_INCOMES.VIEW,
      },
      {
        id: "incomes",
        label: "Incomes",
        href: "/admin/cashbook/incomes",
        permission: PERMISSIONS.OTHER_INCOMES.VIEW,
      },
      {
        id: "expenses",
        label: "Expenses",
        href: "/admin/cashbook/expenses",
        permission: PERMISSIONS.OTHER_EXPENSE.VIEW,
      },
    ],
  },
  {
    id: "support",
    label: "Support",
    icon: "Headphones",
    href: "/admin/support",
    permission: PERMISSIONS.SUPPORT.MANAGE,
  },
  {
    id: "complaint-management",
    label: "Complaint Management",
    icon: "AlertCircle",
    href: "/admin/complaints",
    permission: [
      PERMISSIONS.COMPLAINT.VIEW,
      PERMISSIONS.COMPLAINT.VIEW_OWN,
      PERMISSIONS.COMPLAINT.VIEW_ALL,
    ],
  },
  {
    id: "fraud-checker",
    label: "Fraud Checker",
    icon: "CircleCheckBig",
    href: "/admin/fraud-checker",
    permission: PERMISSIONS.OTHERS.FRAUD_CHECKER,
  },
  {
    id: "profit-loss",
    label: "Daily Profit & Loss",
    icon: "TrendingUp",
    href: "/admin/daily-profit-loss",
    permission: PERMISSIONS.DAILY_LOSS_PROFIT.VIEW,
  },
  {
    id: "ip-mobile-blocked",
    label: "IP & Mobile Blocked",
    icon: "Lock",
    href: "/admin/ip-mobile-blocked",
    permission: PERMISSIONS.OTHERS.IP_MOBILE_BLOCKED,
  },
  {
    id: "settings",
    label: "Settings",
    icon: "Settings",
    children: [
      {
        id: "api-settings",
        label: "API",
        href: "/admin/settings/api",
        superAdminOnly: true,
      },
      {
        id: "general-settings",
        label: "General ",
        href: "/admin/settings/general",
        permission: PERMISSIONS.SETTINGS.GENERAL,
      },
      {
        id: "order-limiter",
        label: "Order Settings",
        href: "/admin/settings/order-limiter",
        permission: PERMISSIONS.SETTINGS.ORDER_LIMITER,
      },
      {
        id: "gateway",
        label: "Gateway",
        href: "/admin/settings/gateway",
        permission: PERMISSIONS.SETTINGS.GATEWAY,
      },
      {
        id: "delivery-settings",
        label: "Delivery ",
        href: "/admin/settings/shipping",
        permission: PERMISSIONS.SETTINGS.COURIER,
      },
      {
        id: "steadfast-webhook-events",
        label: "Steadfast Webhook Events",
        href: "/admin/settings/shipping/webhook-events",
        permission: PERMISSIONS.ORDER.ALL,
      },
      {
        id: "sms-settings",
        label: "SMS ",
        href: "/admin/settings/sms",
        permission: PERMISSIONS.SETTINGS.SMS,
      },
      {
        id: "email-settings",
        label: "Email ",
        href: "/admin/settings/email",
        permission: PERMISSIONS.SETTINGS.EMAIL,
      },
      {
        id: "courier-settings",
        label: "Courier Credentials",
        href: "/admin/settings/couriers",
        permission: PERMISSIONS.SETTINGS.COURIER_FRAUD,
      },
      {
        id: "invoice-settings",
        label: "Invoice ",
        href: "/admin/settings/invoice",
        permission: PERMISSIONS.SETTINGS.INVOICE,
      },
      {
        id: "site-settings",
        label: "Site Settings",
        href: "/admin/settings/site",
        permission: PERMISSIONS.SETTINGS.SITE,
      },
      {
        id: "import-settings",
        label: "Import",
        href: "/admin/settings/import",
        permission: PERMISSIONS.SETTINGS.IMPORT,
      },
      {
        id: "ivr-settings",
        label: "IVR Settings",
        href: "/admin/settings/ivr",
        permission: PERMISSIONS.SETTINGS.GENERAL,
      },
      {
        id: "security-settings",
        label: "Security Settings",
        href: "/admin/settings/security",
        permission: PERMISSIONS.SETTINGS.GENERAL, // Only accessible to masteradmin (checked in page)
      },
      {
        id: "commerce-integrations",
        label: "Commerce Stores",
        href: "/admin/settings/commerce",
        permission: PERMISSIONS.SETTINGS.GENERAL,
      },
      {
        id: "device-settings",
        label: "Device",
        href: "/admin/settings/device",
        permission: PERMISSIONS.OTHERS.IP_MOBILE_BLOCKED,
      },
    ],
  },
  {
    id: "ivr-dashboard",
    label: "IVR Dashboard",
    icon: "Phone",
    href: "/admin/ivr",
    permission: PERMISSIONS.SETTINGS.GENERAL,
  },
  {
    id: "content-management",
    label: "Content Management",
    icon: "FileText",
    children: [
      {
        id: "navbar",
        label: "Navbar",
        href: "/admin/content-management/navbar",
        permission: PERMISSIONS.CONTENT_MANAGEMENT.MANAGE,
      },
      {
        id: "hero-sections",
        label: "Hero Sections",
        href: "/admin/content-management/hero-sections",
        permission: PERMISSIONS.CONTENT_MANAGEMENT.MANAGE,
      },
      {
        id: "social-links",
        label: "Social Links",
        href: "/admin/content-management/social-links",
        permission: PERMISSIONS.CONTENT_MANAGEMENT.MANAGE,
      },
      {
        id: "static-pages",
        label: "Static Pages",
        href: "/admin/content-management/static-pages",
        permission: PERMISSIONS.CONTENT_MANAGEMENT.MANAGE,
      },
      {
        id: "faq",
        label: "FAQ",
        href: "/admin/content-management/faq",
        permission: PERMISSIONS.CONTENT_MANAGEMENT.MANAGE,
      },
    ],
  },
];
