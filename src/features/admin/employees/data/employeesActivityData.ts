import { AdminActivitySummary, AdminOrder } from "../types/employeesActivity";

// Sample admin orders data
export const adminOrdersData: AdminOrder[] = [
  {
    id: "1",
    orderId: "ORD-2024-001",
    items: [
      {
        id: "1",
        name: "Wireless Bluetooth Headphones",
        quantity: 2,
        price: 199.99,
        image:
          "https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
      },
      {
        id: "2",
        name: "Phone Case",
        quantity: 1,
        price: 29.99,
        image:
          "https://images.pexels.com/photos/1275229/pexels-photo-1275229.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
      },
    ],
    orderDate: "2024-01-15T10:30:00Z",
    status: "delivered",
    shippingName: "Sarah Johnson",
    shippingAddress: "123 Main St, New York, NY 10001",
    shippingMobile: "+1 (555) 123-4567",
    orderTotal: 429.97,
    discount: 30.0,
    shippingCost: 15.0,
    paid: 414.97,
    due: 0,
    paymentStatus: "paid",
  },
  {
    id: "2",
    orderId: "ORD-2024-002",
    items: [
      {
        id: "3",
        name: "Smart Fitness Watch",
        quantity: 1,
        price: 299.99,
        image:
          "https://images.pexels.com/photos/437037/pexels-photo-437037.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
      },
    ],
    orderDate: "2024-01-14T16:45:00Z",
    status: "shipped",
    shippingName: "Michael Chen",
    shippingAddress: "456 Oak Ave, Los Angeles, CA 90210",
    shippingMobile: "+1 (555) 234-5678",
    orderTotal: 299.99,
    discount: 0,
    shippingCost: 12.0,
    paid: 200.0,
    due: 111.99,
    paymentStatus: "partial",
  },
  {
    id: "3",
    orderId: "ORD-2024-003",
    items: [
      {
        id: "4",
        name: "Premium Coffee Maker",
        quantity: 1,
        price: 149.99,
        image:
          "https://images.pexels.com/photos/324028/pexels-photo-324028.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
      },
      {
        id: "5",
        name: "Coffee Beans (2 packs)",
        quantity: 2,
        price: 24.99,
        image:
          "https://images.pexels.com/photos/894695/pexels-photo-894695.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
      },
    ],
    orderDate: "2024-01-13T09:20:00Z",
    status: "processing",
    shippingName: "Emily Rodriguez",
    shippingAddress: "789 Pine St, Chicago, IL 60601",
    shippingMobile: "+1 (555) 345-6789",
    orderTotal: 199.97,
    discount: 15.0,
    shippingCost: 10.0,
    paid: 0,
    due: 194.97,
    paymentStatus: "unpaid",
  },
  {
    id: "4",
    orderId: "ORD-2024-004",
    items: [
      {
        id: "6",
        name: "Organic Cotton T-Shirt",
        quantity: 3,
        price: 29.99,
        image:
          "https://images.pexels.com/photos/1020585/pexels-photo-1020585.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
      },
    ],
    orderDate: "2024-01-12T14:15:00Z",
    status: "cancelled",
    shippingName: "David Thompson",
    shippingAddress: "321 Elm St, Houston, TX 77001",
    shippingMobile: "+1 (555) 456-7890",
    orderTotal: 89.97,
    discount: 10.0,
    shippingCost: 8.0,
    paid: 0,
    due: 0,
    paymentStatus: "unpaid",
  },
  {
    id: "5",
    orderId: "ORD-2024-005",
    items: [
      {
        id: "7",
        name: "Gaming Mechanical Keyboard",
        quantity: 1,
        price: 129.99,
        image:
          "https://images.pexels.com/photos/2115256/pexels-photo-2115256.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
      },
      {
        id: "8",
        name: "Gaming Mouse",
        quantity: 1,
        price: 79.99,
        image:
          "https://images.pexels.com/photos/2115257/pexels-photo-2115257.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
      },
    ],
    orderDate: "2024-01-11T11:00:00Z",
    status: "pending",
    shippingName: "Lisa Anderson",
    shippingAddress: "654 Maple Dr, Phoenix, AZ 85001",
    shippingMobile: "+1 (555) 567-8901",
    orderTotal: 209.98,
    discount: 20.0,
    shippingCost: 15.0,
    paid: 204.98,
    due: 0,
    paymentStatus: "paid",
  },
  {
    id: "6",
    orderId: "ORD-2024-006",
    items: [
      {
        id: "9",
        name: "Wireless Charger",
        quantity: 2,
        price: 49.99,
        image:
          "https://images.pexels.com/photos/4526414/pexels-photo-4526414.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
      },
    ],
    orderDate: "2024-01-10T08:30:00Z",
    status: "refunded",
    shippingName: "Robert Kim",
    shippingAddress: "987 Cedar Ln, Philadelphia, PA 19101",
    shippingMobile: "+1 (555) 678-9012",
    orderTotal: 99.98,
    discount: 5.0,
    shippingCost: 12.0,
    paid: 106.98,
    due: 0,
    paymentStatus: "paid",
  },
];

// Calculate summary data
export const calculateAdminSummary = (
  orders: AdminOrder[]
): AdminActivitySummary => {
  const activeOrders = orders.filter((order) => order.status !== "cancelled");

  const totalOrders = activeOrders.length;
  const totalRevenue = activeOrders.reduce(
    (sum, order) => sum + (order.orderTotal - order.discount),
    0
  );
  const totalShipping = activeOrders.reduce(
    (sum, order) => sum + order.shippingCost,
    0
  );
  const totalDiscount = activeOrders.reduce(
    (sum, order) => sum + order.discount,
    0
  );
  const grandTotal = totalRevenue + totalShipping;
  const totalPaid = activeOrders.reduce((sum, order) => sum + order.paid, 0);
  const totalDue = activeOrders.reduce((sum, order) => sum + order.due, 0);
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  return {
    totalOrders,
    totalRevenue,
    totalShipping,
    totalDiscount,
    grandTotal,
    totalPaid,
    totalDue,
    averageOrderValue,
  };
};
