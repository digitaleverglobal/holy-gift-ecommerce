import { MenuItem } from "@/types/sidebar";

export const menuData: MenuItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "LayoutDashboard",
    href: "/admin/dashboard",
    isActive: true,
  },
  {
    id: "pos",
    label: "POS",
    icon: "Printer",
    href: "/admin/pos",
  },
  {
    id: "order-management",
    label: "Order Management",
    icon: "ShoppingCart",
    children: [
      {
        id: "order-create",
        label: "Create Order",
        href: "/admin/order-management/create",
      },
      {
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
        id: "incomplete-orders",
        label: "Incomplete Orders",
        href: "/admin/order-management/orders/incomplete-orders",
      },

      {
        id: "return-collection",
        label: "Return Collection",
        href: "/admin/order-management/return-collection",
      },
      {
        id: "blocked-customers",
        label: "Blocked Customers",
        href: "/admin/order-management/blocked-customers",
      },
      {
        id: "whitelisted-customer",
        label: "Whitelisted Customers",
        href: "/admin/order-management/whitelisted-customer",
      },
      // {
      //   id: "refund-requests",
      //   label: "Refund Requests",
      //   children: [
      //     {
      //       id: "pending",
      //       label: "Pending",
      //       badge: 2,
      //     },
      //     {
      //       id: "approved",
      //       label: "Approved",
      //       badge: 1,
      //     },
      //     {
      //       id: "under-review",
      //       label: "Under Review",
      //       badge: 3,
      //     },
      //     {
      //       id: "rejected",
      //       label: "Rejected",
      //       badge: 1,
      //     },
      //     {
      //       id: "refunded",
      //       label: "Refunded",
      //       badge: 1,
      //     },
      //   ],
      // },
    ],
  },
  {
    id: "pre-order",
    label: "Pre-Order",
    icon: "ScrollText",
    href: "/admin/pre-orders",
  },
  {
    id: "follow-ups",
    label: "Follow Ups",
    icon: "Calendar",
    href: "/admin/followups",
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
      },
      {
        id: "brands",
        label: "Brands",
        href: "/admin/product-management/brands",
      },
      {
        id: "product-attributes",
        label: "Attributes",
        href: "/admin/product-management/attributes",
      },
      {
        id: "suppliers",
        label: "Suppliers",
        href: "/admin/product-management/suppliers",
      },
      {
        id: "products",
        label: "Products",
        children: [
          {
            id: "all-products",
            label: "All Products",
            href: "/admin/product-management/products/all",
          },
          {
            id: "add-product",
            label: "Add Product",
            href: "/admin/product-management/products/add",
          },
          {
            id: "bulk-upload",
            label: "Bulk Upload",
            href: "/admin/product-management/products/bulk-upload",
          },
        ],
      },
      {
        id: "highlight-products",
        label: "Highlight Products",
        href: "/admin/product-management/highlight-products",
      },
    ],
  },
  {
    id: "inventory-management",
    label: "Inventory ",
    icon: "Package",
    children: [
      {
        id: "purchase",
        label: "Purchase",
        href: "/admin/inventory/purchase",
      },

      {
        id: "stock-adjustment",
        label: "Stock Adjustment",
        href: "/admin/inventory/stock-adjustment",
      },
    ],
  },
  {
    id: "user-management",
    label: "User Management",
    icon: "Users",
    children: [
      {
        id: "customers",
        label: "Customers",
        href: "/admin/user-management/customers",
      },
      {
        id: "admins",
        label: "Admins",
        href: "/admin/user-management/admins",
      },

      {
        id: "roles-permissions",
        label: "Roles & Permissions",
        href: "/admin/user-management/roles-permissions",
      },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: "BarChart",
    children: [
      {
        id: "employee-activities",
        label: "Employee Activities",
        href: "/admin/reports/employee-activities",
      },
      {
        id: "summary",
        label: "Summary",
        href: "/admin/reports/summary",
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
      },
      {
        id: "campaign",
        label: "Campaign",
        href: "/admin/promotion-management/campaign/campaign-list",
      },
      {
        id: "collection",
        label: "Collection",
        href: "/admin/promotion-management/collection/collection-list",
      },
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
      },
      {
        id: "incomes",
        label: "Incomes",
        href: "/admin/cashbook/incomes",
      },
      {
        id: "expenses",
        label: "Expenses",
        href: "/admin/cashbook/expenses",
      },
    ],
  },
  {
    id: "support",
    label: "Support",
    icon: "Headphones",
    href: "/admin/support",
  },
  {
    id: "fraud-checker",
    label: "Fraud Checker",
    icon: "CircleCheckBig",
    href: "/admin/fraud-checker",
  },
  {
    id: "profit-loss",
    label: "Daily Profit & Loss",
    icon: "TrendingUp",
    href: "/admin/daily-profit-loss",
  },
  {
    id: "ip-mobile-blocked",
    label: "IP & Mobile Blocked",
    icon: "Lock",
    href: "/admin/ip-mobile-blocked",
  },
  {
    id: "settings",
    label: "Settings",
    icon: "Settings",
    children: [
      {
        id: "general-settings",
        label: "General ",
        href: "/admin/settings/general",
      },
      {
        id: "order-limiter",
        label: "Order Limiter ",
        href: "/admin/settings/order-limiter",
      },
      {
        id: "gateway",
        label: "Gateway",
        href: "/admin/settings/gateway",
      },
      {
        id: "delivery-settings",
        label: "Delivery ",
        href: "/admin/settings/shipping",
      },
      {
        id: "sms-settings",
        label: "SMS ",
        href: "/admin/settings/sms",
      },
      {
        id: "email-settings",
        label: "Email ",
        href: "/admin/settings/email",
      },
      {
        id: "invoice-settings",
        label: "Invoice ",
        href: "/admin/settings/invoice",
      },
      {
        id: "site-settings",
        label: "Site Settings",
        href: "/admin/settings/site",
      },
    ],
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
      },
      {
        id: "hero-sections",
        label: "Hero Sections",
        href: "/admin/content-management/hero-sections",
      },
      {
        id: "social-links",
        label: "Social Links",
        href: "/admin/content-management/social-links",
      },
      {
        id: "static-pages",
        label: "Static Pages",
        href: "/admin/content-management/static-pages",
      },
      {
        id: "faq",
        label: "FAQ",
        href: "/admin/content-management/faq",
      },
    ],
  },
];
