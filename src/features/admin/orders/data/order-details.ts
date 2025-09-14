import { OrderDetails } from "../types/order_details";

export const mockOrderDetails: OrderDetails = {
  id: "ORD001",
  invoiceId: "INV-2024-001",
  status: "processing",
  createdAt: "2024-01-15T10:30:00Z",
  updatedAt: "2024-01-20T14:45:00Z",
  assignedTo: "John Doe",
  referenceNo: "REF-001",

  shippingAddress: {
    mobile: "+8801712345678",
    alternativeNumber: "+8801987654321",
    name: "Ahmed Rahman",
    email: "ahmed.rahman@example.com",
    address: "House 123, Road 5, Dhanmondi, Dhaka",
    district: "Dhaka",
    totalOrders: 15,
    completedDelivered: 12,
    orderSource: "Landing Page",
    orderTag: "urgent",
    customerTag: "vip",
  },

  courierSuccessRates: {
    pathao: { total: 50, success: 35, failed: 15, percentage: 70 },
    steadfast: { total: 80, success: 68, failed: 12, percentage: 85 },
    redx: { total: 30, success: 21, failed: 9, percentage: 70 },
    paperfly: { total: 20, success: 16, failed: 4, percentage: 80 },
    bizmation: { total: 10, success: 7, failed: 3, percentage: 70 },
    total: { total: 190, success: 147, failed: 43, percentage: 77.4 },
  },

  products: [
    {
      id: "PROD001",
      name: "Smartphone Case Premium",
      image:
        "https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?auto=compress&cs=tinysrgb&w=100",
      variant: "Black, Large",
      unitPrice: 500,
      quantity: 2,
      availableQuantity: 50,
      discount: 50,
      subTotal: 950,
      followUpDate: "2024-01-25",
      followUpNote: "Customer requested color change",
    },
    {
      id: "PROD002",
      name: "Wireless Headphones",
      image:
        "https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=100",
      variant: "Blue, Standard",
      unitPrice: 1200,
      quantity: 1,
      availableQuantity: 25,
      discount: 100,
      subTotal: 1100,
    },
  ],

  orderSummary: {
    subTotal: 2050,
    discountAmount: 150,
    discountType: "tk",
    afterDiscount: 1900,
    shippingCharge: 60,
    grandTotal: 1960,
    paidAmount: 1000,
    dueAmount: 960,
    courierChargedToMe: 60,
    couponApply: 0,
    paymentMethod: "Cash on Delivery",
    orderNote: "Customer requested fast delivery",
    deliveryNote: "Call before delivery",
    packingNote: "Handle with care",
    salesNote: "VIP customer",
  },

  staffNotes: [
    {
      id: "NOTE001",
      note: "Customer called to confirm delivery address",
      addedBy: "John Doe",
      createdAt: "2024-01-16T09:30:00Z",
    },
    {
      id: "NOTE002",
      note: "Product packed and ready for shipment",
      addedBy: "Jane Smith",
      createdAt: "2024-01-17T14:20:00Z",
    },
  ],

  customerNotes: [
    {
      id: "CNOTE001",
      note: "Please deliver after 6 PM",
      addedBy: "Ahmed Rahman",
      createdAt: "2024-01-15T11:00:00Z",
    },
  ],

  payments: [
    {
      id: "PAY001",
      date: "2024-01-15T10:30:00Z",
      amount: 500,
      addedBy: "John Doe",
      paymentMethod: "bKash",
      note: "Advance payment",
      status: "completed",
    },
    {
      id: "PAY002",
      date: "2024-01-18T15:45:00Z",
      amount: 500,
      addedBy: "Jane Smith",
      paymentMethod: "Cash",
      note: "Partial payment",
      status: "completed",
    },
  ],

  statusTracking: [
    {
      id: "TRACK001",
      date: "2024-01-15T10:30:00Z",
      fromStatus: "pending",
      toStatus: "confirmed",
      addedBy: "John Doe",
    },
    {
      id: "TRACK002",
      date: "2024-01-16T14:20:00Z",
      fromStatus: "confirmed",
      toStatus: "processing",
      addedBy: "Jane Smith",
    },
  ],
};

export const bdDistricts = [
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
  "Faridpur",
  "Manikganj",
  "Munshiganj",
  "Narsingdi",
  "Shariatpur",
];

export const orderTags = ["urgent", "normal", "bulk", "wholesale", "retail"];
export const customerTags = ["vip", "regular", "new", "premium", "wholesale"];
export const orderStatuses = [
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
  "hold",
];
export const paymentMethods = [
  "Cash",
  "bKash",
  "Nagad",
  "Rocket",
  "Bank Transfer",
  "Card",
];
