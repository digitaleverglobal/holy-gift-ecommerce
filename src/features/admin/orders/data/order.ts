import { Order, OrderStats, QuickActionData } from "../types/order";

export const mockOrders: Order[] = [
  {
    id: "ORD001",
    invoiceId: "INV-2024-001",
    status: "delivered",
    customerName: "Ahmed Rahman",
    customerPhone: "+8801712345678",
    orderSource: "landing_page",
    createdAt: "2024-01-15T10:30:00Z",
    updatedAt: "2024-01-20T14:45:00Z",
    submittedAt: "2024-01-16T09:00:00Z",
    statusAddedAt: "2024-01-20T14:45:00Z",
    noteAddedAt: "2024-01-18T11:20:00Z",
    assignedEmployee: "John Doe",
    updatedBy: "Jane Smith",
    courier: {
      name: "steadfast",
      status: "delivered",
      submittedAt: "2024-01-16T09:00:00Z",
      trackingId: "SF123456789",
    },
    items: [
      {
        id: "ITEM001",
        productName: "Smartphone Case",
        quantity: 2,
        availableQuantity: 50,
        price: 500,
        discount: 50,
        afterDiscount: 450,
      },
      {
        id: "ITEM002",
        productName: "Screen Protector",
        quantity: 1,
        availableQuantity: 100,
        price: 200,
        discount: 20,
        afterDiscount: 180,
      },
    ],
    pricing: {
      total: 1080,
      discount: 70,
      paid: 1080,
      due: 0,
    },
    paymentStatus: "full_paid",
    notes: "Customer requested fast delivery",
    tags: ["urgent", "vip"],
    district: "Dhaka",
    website: "main_site",
    isPrinted: true,
    courierCharged: true,
    courierSuccessRate: 85,
  },
  {
    id: "ORD002",
    invoiceId: "INV-2024-002",
    status: "cancelled",
    customerName: "Fatima Khan",
    customerPhone: "+8801798765432",
    orderSource: "facebook",
    createdAt: "2024-01-18T15:20:00Z",
    updatedAt: "2024-01-19T10:30:00Z",
    assignedEmployee: "Mike Johnson",
    updatedBy: "Sarah Wilson",
    courier: {
      name: "pathao",
      status: "cancelled",
      submittedAt: "2024-01-18T16:00:00Z",
    },
    items: [
      {
        id: "ITEM003",
        productName: "Wireless Headphones",
        quantity: 1,
        availableQuantity: 25,
        price: 1500,
        discount: 100,
        afterDiscount: 1400,
      },
    ],
    pricing: {
      total: 1400,
      discount: 100,
      paid: 0,
      due: 1400,
    },
    paymentStatus: "full_due",
    notes: "Customer changed mind",
    tags: ["cancelled"],
    district: "Chittagong",
    website: "main_site",
    isPrinted: false,
    courierCharged: false,
    courierSuccessRate: 60,
  },
  {
    id: "ORD003",
    invoiceId: "INV-2024-003",
    status: "processing",
    customerName: "Mohammad Ali",
    customerPhone: "+8801534567890",
    orderSource: "whatsapp",
    createdAt: "2024-01-20T09:15:00Z",
    updatedAt: "2024-01-20T09:15:00Z",
    assignedEmployee: "Lisa Brown",
    updatedBy: "Lisa Brown",
    courier: {
      name: "redx",
      status: "pending",
    },
    items: [
      {
        id: "ITEM004",
        productName: "Gaming Mouse",
        quantity: 1,
        availableQuantity: 15,
        price: 800,
        discount: 0,
        afterDiscount: 800,
      },
    ],
    pricing: {
      total: 800,
      discount: 0,
      paid: 400,
      due: 400,
    },
    paymentStatus: "semi_paid",
    notes: "Processing order",
    tags: ["new"],
    district: "Sylhet",
    website: "mobile_app",
    isPrinted: false,
    courierCharged: false,
    courierSuccessRate: 75,
  },
];

export const orderStatuses = [
  "All Status",
  "pending",
  "confirmed",
  "processing",
  "in_courier",
  "delivered",
  "completed",
  "cancelled",
  "returned",
  "pending_return",
  "damage",
  "hand_delivery_completed",
  "hold",
];

export const employees = [
  "All Employees",
  "John Doe",
  "Jane Smith",
  "Mike Johnson",
  "Sarah Wilson",
  "Lisa Brown",
  "David Lee",
  "Emma Davis",
];

export const employeeActions = [
  "All Actions",
  "order_created",
  "order_assigned",
  "status_added",
  "note_added",
];

export const orderSources = [
  "All Sources",
  "no_source",
  "landing_page",
  "mobile_call",
  "messenger",
  "whatsapp",
  "facebook",
  "bulk_sms",
  "failed_orders",
  "wordpress_website",
  "pos",
  "tiktok",
  "google",
];

export const orderTags = [
  "All Tags",
  "urgent",
  "vip",
  "new",
  "cancelled",
  "returned",
  "bulk",
];

export const couriers = ["All Couriers", "steadfast", "pathao", "redx"];

export const courierStatuses = [
  "All Status",
  "pending",
  "delivered",
  "approval_pending",
  "partial_delivered_approval_pending",
  "cancelled_approval_pending",
];

export const paymentStatuses = [
  "All Payment Status",
  "full_due",
  "full_paid",
  "semi_paid",
];

export const websites = [
  "All Websites",
  "main_site",
  "mobile_app",
  "facebook_shop",
  "instagram_shop",
];

export const printStatuses = ["All Print Status", "printed", "non_printed"];

export const courierChargedOptions = ["All", "yes", "no"];

// Mock stats data
export const mockOrderStats: OrderStats = {
  delivered: { count: 150, percentage: 35.7 },
  cancelled: { count: 80, percentage: 19.0 },
  completed: { count: 120, percentage: 28.6 },
  confirmed: { count: 45, percentage: 10.7 },
  damage: { count: 15, percentage: 3.6 },
  hand_delivery_completed: { count: 10, percentage: 2.4 },
};

// Mock quick action data
export const mockQuickActionData: QuickActionData = {
  orderItems: mockOrders.flatMap((order) => order.items),
  orderSources: {
    "Landing Page": 45,
    Facebook: 32,
    WhatsApp: 28,
    "Mobile Call": 20,
    Instagram: 15,
  },
  duplicateOrders: [
    {
      id: "DUP001",
      name: "Ahmed Rahman",
      mobile: "+8801712345678",
      totalOrders: 5,
      cancelledOrders: 1,
      courierSuccessRate: { total: 5, success: 4, failed: 1 },
    },
    {
      id: "DUP002",
      name: "Fatima Khan",
      mobile: "+8801798765432",
      totalOrders: 3,
      cancelledOrders: 2,
      courierSuccessRate: { total: 3, success: 1, failed: 2 },
    },
  ],
  employeeOrders: {
    "John Doe": 25,
    "Jane Smith": 30,
    "Mike Johnson": 20,
    "Sarah Wilson": 18,
    "Lisa Brown": 22,
  },
  locationOrders: {
    Dhaka: 85,
    Chittagong: 45,
    Sylhet: 30,
    Rajshahi: 25,
    Khulna: 20,
  },
  courierStatus: {
    Delivered: 120,
    Pending: 45,
    "In Transit": 30,
    Cancelled: 25,
  },
};

export const districts = [
  "All Districts",
  "Dhaka",
  "Chittagong",
  "Rajshahi",
  "Khulna",
  "Barisal",
  "Sylhet",
  "Rangpur",
  "Mymensingh",
  "Gazipur",
  "Narayanganj",
  "Comilla",
  "Bogra",
  "Jessore",
  "Kushtia",
  "Pabna",
  "Sirajganj",
  "Tangail",
];

export const products = [
  "All Products",
  "Smartphone Case",
  "Screen Protector",
  "Wireless Headphones",
  "Gaming Mouse",
  "Laptop Stand",
  "USB Cable",
  "Power Bank",
  "Bluetooth Speaker",
];

export const courierSuccessRates = [
  { value: "all", label: "All" },
  { value: "10", label: "Greater than 10%" },
  { value: "20", label: "Greater than 20%" },
  { value: "30", label: "Greater than 30%" },
  { value: "40", label: "Greater than 40%" },
  { value: "50", label: "Greater than 50%" },
  { value: "60", label: "Greater than 60%" },
  { value: "70", label: "Greater than 70%" },
  { value: "80", label: "Greater than 80%" },
  { value: "90", label: "Greater than 90%" },
  { value: "100", label: "100%" },
];

export const timeRanges = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last_week", label: "Last Week" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_year", label: "This Year" },
  { value: "last_year", label: "Last Year" },
  { value: "max", label: "All Time" },
  { value: "date_range", label: "Date Range" },
];
