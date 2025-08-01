export interface Permission {
  id: string;
  name: string;
  description: string;
  module: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  usersCount: number;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface MenuPermission {
  id: string;
  name: string;
  icon: string;
  permissions: Permission[];
}

// All available permissions organized by menu
export const menuPermissions: MenuPermission[] = [
  {
    id: "dashboard",
    name: "Dashboard",
    icon: "LayoutDashboard",
    permissions: [
      {
        id: "dashboard.view",
        name: "View Dashboard",
        description: "Access to main dashboard",
        module: "dashboard",
      },
      {
        id: "dashboard.analytics",
        name: "View Analytics",
        description: "Access to analytics data",
        module: "dashboard",
      },
      {
        id: "dashboard.export",
        name: "Export Data",
        description: "Export dashboard data",
        module: "dashboard",
      },
    ],
  },
  {
    id: "users",
    name: "User Management",
    icon: "Users",
    permissions: [
      {
        id: "users.view",
        name: "View Users",
        description: "View user list and details",
        module: "users",
      },
      {
        id: "users.create",
        name: "Create Users",
        description: "Add new users to system",
        module: "users",
      },
      {
        id: "users.edit",
        name: "Edit Users",
        description: "Modify user information",
        module: "users",
      },
      {
        id: "users.delete",
        name: "Delete Users",
        description: "Remove users from system",
        module: "users",
      },
      {
        id: "users.export",
        name: "Export Users",
        description: "Export user data",
        module: "users",
      },
      {
        id: "users.import",
        name: "Import Users",
        description: "Bulk import users",
        module: "users",
      },
    ],
  },
  {
    id: "products",
    name: "Product Management",
    icon: "Package",
    permissions: [
      {
        id: "products.view",
        name: "View Products",
        description: "View product catalog",
        module: "products",
      },
      {
        id: "products.create",
        name: "Create Products",
        description: "Add new products",
        module: "products",
      },
      {
        id: "products.edit",
        name: "Edit Products",
        description: "Modify product details",
        module: "products",
      },
      {
        id: "products.delete",
        name: "Delete Products",
        description: "Remove products",
        module: "products",
      },
      {
        id: "products.inventory",
        name: "Manage Inventory",
        description: "Update stock levels",
        module: "products",
      },
      {
        id: "products.pricing",
        name: "Manage Pricing",
        description: "Update product prices",
        module: "products",
      },
      {
        id: "products.categories",
        name: "Manage Categories",
        description: "Manage product categories",
        module: "products",
      },
    ],
  },
  {
    id: "orders",
    name: "Order Management",
    icon: "ShoppingCart",
    permissions: [
      {
        id: "orders.view",
        name: "View Orders",
        description: "View order list and details",
        module: "orders",
      },
      {
        id: "orders.create",
        name: "Create Orders",
        description: "Create manual orders",
        module: "orders",
      },
      {
        id: "orders.edit",
        name: "Edit Orders",
        description: "Modify order details",
        module: "orders",
      },
      {
        id: "orders.cancel",
        name: "Cancel Orders",
        description: "Cancel orders",
        module: "orders",
      },
      {
        id: "orders.refund",
        name: "Process Refunds",
        description: "Handle order refunds",
        module: "orders",
      },
      {
        id: "orders.shipping",
        name: "Manage Shipping",
        description: "Update shipping status",
        module: "orders",
      },
      {
        id: "orders.export",
        name: "Export Orders",
        description: "Export order data",
        module: "orders",
      },
    ],
  },
  {
    id: "finance",
    name: "Financial Management",
    icon: "DollarSign",
    permissions: [
      {
        id: "finance.view",
        name: "View Financial Data",
        description: "Access financial reports",
        module: "finance",
      },
      {
        id: "finance.revenue",
        name: "View Revenue",
        description: "Access revenue reports",
        module: "finance",
      },
      {
        id: "finance.expenses",
        name: "Manage Expenses",
        description: "Handle expense tracking",
        module: "finance",
      },
      {
        id: "finance.invoices",
        name: "Manage Invoices",
        description: "Create and manage invoices",
        module: "finance",
      },
      {
        id: "finance.payments",
        name: "Process Payments",
        description: "Handle payment processing",
        module: "finance",
      },
      {
        id: "finance.export",
        name: "Export Financial Data",
        description: "Export financial reports",
        module: "finance",
      },
    ],
  },
  {
    id: "analytics",
    name: "Analytics & Reports",
    icon: "BarChart3",
    permissions: [
      {
        id: "analytics.view",
        name: "View Analytics",
        description: "Access analytics dashboard",
        module: "analytics",
      },
      {
        id: "analytics.reports",
        name: "Generate Reports",
        description: "Create custom reports",
        module: "analytics",
      },
      {
        id: "analytics.export",
        name: "Export Reports",
        description: "Export analytics data",
        module: "analytics",
      },
      {
        id: "analytics.advanced",
        name: "Advanced Analytics",
        description: "Access advanced analytics features",
        module: "analytics",
      },
    ],
  },
  {
    id: "settings",
    name: "System Settings",
    icon: "Settings",
    permissions: [
      {
        id: "settings.view",
        name: "View Settings",
        description: "Access system settings",
        module: "settings",
      },
      {
        id: "settings.general",
        name: "General Settings",
        description: "Modify general settings",
        module: "settings",
      },
      {
        id: "settings.security",
        name: "Security Settings",
        description: "Manage security configurations",
        module: "settings",
      },
      {
        id: "settings.integrations",
        name: "Manage Integrations",
        description: "Configure third-party integrations",
        module: "settings",
      },
      {
        id: "settings.backup",
        name: "System Backup",
        description: "Manage system backups",
        module: "settings",
      },
    ],
  },
  {
    id: "roles",
    name: "Roles & Permissions",
    icon: "Shield",
    permissions: [
      {
        id: "roles.view",
        name: "View Roles",
        description: "View roles and permissions",
        module: "roles",
      },
      {
        id: "roles.create",
        name: "Create Roles",
        description: "Create new roles",
        module: "roles",
      },
      {
        id: "roles.edit",
        name: "Edit Roles",
        description: "Modify existing roles",
        module: "roles",
      },
      {
        id: "roles.delete",
        name: "Delete Roles",
        description: "Remove roles from system",
        module: "roles",
      },
      {
        id: "roles.assign",
        name: "Assign Roles",
        description: "Assign roles to users",
        module: "roles",
      },
    ],
  },
];

// Sample roles data
export const rolesData: Role[] = [
  {
    id: "1",
    name: "Super Admin",
    description: "Full system access with all permissions",
    permissions: menuPermissions.flatMap((menu) =>
      menu.permissions.map((p) => p.id)
    ),
    usersCount: 2,
    status: "active",
    createdAt: "2024-01-15T10:30:00Z",
    updatedAt: "2024-01-15T10:30:00Z",
    createdBy: "System",
  },
  {
    id: "2",
    name: "Admin",
    description: "Administrative access with most permissions",
    permissions: [
      "dashboard.view",
      "dashboard.analytics",
      "users.view",
      "users.create",
      "users.edit",
      "products.view",
      "products.create",
      "products.edit",
      "products.inventory",
      "orders.view",
      "orders.edit",
      "orders.shipping",
      "analytics.view",
      "analytics.reports",
    ],
    usersCount: 5,
    status: "active",
    createdAt: "2024-01-16T14:20:00Z",
    updatedAt: "2024-01-20T09:15:00Z",
    createdBy: "John Doe",
  },
  {
    id: "3",
    name: "Manager",
    description: "Management level access for operations",
    permissions: [
      "dashboard.view",
      "users.view",
      "products.view",
      "products.edit",
      "products.inventory",
      "orders.view",
      "orders.edit",
      "orders.shipping",
      "analytics.view",
    ],
    usersCount: 12,
    status: "active",
    createdAt: "2024-01-18T11:45:00Z",
    updatedAt: "2024-01-22T16:30:00Z",
    createdBy: "Jane Smith",
  },
  {
    id: "4",
    name: "Sales Representative",
    description: "Sales focused permissions for customer management",
    permissions: [
      "dashboard.view",
      "users.view",
      "products.view",
      "orders.view",
      "orders.create",
      "orders.edit",
    ],
    usersCount: 25,
    status: "active",
    createdAt: "2024-01-20T08:15:00Z",
    updatedAt: "2024-01-25T12:00:00Z",
    createdBy: "Mike Johnson",
  },
  {
    id: "5",
    name: "Customer Support",
    description: "Customer service and support permissions",
    permissions: [
      "dashboard.view",
      "users.view",
      "orders.view",
      "orders.edit",
      "orders.refund",
    ],
    usersCount: 18,
    status: "active",
    createdAt: "2024-01-22T13:30:00Z",
    updatedAt: "2024-01-26T10:45:00Z",
    createdBy: "Sarah Wilson",
  },
  {
    id: "6",
    name: "Inventory Manager",
    description: "Product and inventory management permissions",
    permissions: [
      "dashboard.view",
      "products.view",
      "products.create",
      "products.edit",
      "products.inventory",
      "products.categories",
      "orders.view",
    ],
    usersCount: 8,
    status: "active",
    createdAt: "2024-01-24T15:20:00Z",
    updatedAt: "2024-01-28T14:10:00Z",
    createdBy: "David Brown",
  },
  {
    id: "7",
    name: "Financial Analyst",
    description: "Financial data and reporting access",
    permissions: [
      "dashboard.view",
      "dashboard.analytics",
      "finance.view",
      "finance.revenue",
      "finance.export",
      "analytics.view",
      "analytics.reports",
      "analytics.export",
    ],
    usersCount: 4,
    status: "active",
    createdAt: "2024-01-26T09:00:00Z",
    updatedAt: "2024-01-30T11:30:00Z",
    createdBy: "Lisa Anderson",
  },
  {
    id: "8",
    name: "Read Only User",
    description: "View-only access to basic information",
    permissions: [
      "dashboard.view",
      "users.view",
      "products.view",
      "orders.view",
    ],
    usersCount: 15,
    status: "active",
    createdAt: "2024-01-28T16:45:00Z",
    updatedAt: "2024-02-01T08:20:00Z",
    createdBy: "Tom Wilson",
  },
  {
    id: "9",
    name: "Deprecated Role",
    description: "Old role that is no longer in use",
    permissions: ["dashboard.view"],
    usersCount: 0,
    status: "inactive",
    createdAt: "2024-01-10T12:00:00Z",
    updatedAt: "2024-01-30T17:00:00Z",
    createdBy: "System",
  },
];
