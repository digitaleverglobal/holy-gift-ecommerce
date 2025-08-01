export interface SalesData {
  month: string;
  sales: number;
  orders: number;
  revenue: number;
}

export interface TopCustomer {
  id: string;
  name: string;
  email: string;
  totalSpent: number;
  orders: number;
  avatar: string;
  status: "active" | "inactive";
}

export interface TopEmployee {
  id: string;
  name: string;
  role: string;
  department: string;
  sales: number;
  performance: number;
  avatar: string;
}

export interface TopProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  sold: number;
  revenue: number;
  stock: number;
  image: string;
  trend: "up" | "down" | "stable";
}

export interface RevenueData {
  name: string;
  value: number;
  color: string;
}

export const salesData: SalesData[] = [
  { month: "Jan", sales: 45000, orders: 320, revenue: 125000 },
  { month: "Feb", sales: 52000, orders: 380, revenue: 145000 },
  { month: "Mar", sales: 48000, orders: 350, revenue: 135000 },
  { month: "Apr", sales: 61000, orders: 420, revenue: 165000 },
  { month: "May", sales: 55000, orders: 390, revenue: 155000 },
  { month: "Jun", sales: 67000, orders: 480, revenue: 185000 },
  { month: "Jul", sales: 72000, orders: 520, revenue: 205000 },
  { month: "Aug", sales: 69000, orders: 495, revenue: 195000 },
  { month: "Sep", sales: 78000, orders: 560, revenue: 225000 },
  { month: "Oct", sales: 82000, orders: 590, revenue: 245000 },
  { month: "Nov", sales: 89000, orders: 640, revenue: 275000 },
  { month: "Dec", sales: 95000, orders: 720, revenue: 295000 },
];

export const topCustomers: TopCustomer[] = [
  {
    id: "1",
    name: "Sarah Johnson",
    email: "sarah.johnson@email.com",
    totalSpent: 15420,
    orders: 28,
    avatar:
      "https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
    status: "active",
  },
  {
    id: "2",
    name: "Michael Chen",
    email: "michael.chen@email.com",
    totalSpent: 12890,
    orders: 22,
    avatar:
      "https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
    status: "active",
  },
  {
    id: "3",
    name: "Emily Rodriguez",
    email: "emily.rodriguez@email.com",
    totalSpent: 11250,
    orders: 19,
    avatar:
      "https://images.pexels.com/photos/1130626/pexels-photo-1130626.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
    status: "active",
  },
  {
    id: "4",
    name: "David Thompson",
    email: "david.thompson@email.com",
    totalSpent: 9870,
    orders: 16,
    avatar:
      "https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
    status: "inactive",
  },
  {
    id: "5",
    name: "Lisa Anderson",
    email: "lisa.anderson@email.com",
    totalSpent: 8950,
    orders: 14,
    avatar:
      "https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
    status: "active",
  },
];

export const topEmployees: TopEmployee[] = [
  {
    id: "1",
    name: "Alex Martinez",
    role: "Sales Manager",
    department: "Sales",
    sales: 285000,
    performance: 95,
    avatar:
      "https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
  },
  {
    id: "2",
    name: "Jessica Wong",
    role: "Account Executive",
    department: "Sales",
    sales: 245000,
    performance: 88,
    avatar:
      "https://images.pexels.com/photos/1181424/pexels-photo-1181424.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
  },
  {
    id: "3",
    name: "Robert Kim",
    role: "Product Manager",
    department: "Product",
    sales: 195000,
    performance: 92,
    avatar:
      "https://images.pexels.com/photos/1040880/pexels-photo-1040880.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
  },
  {
    id: "4",
    name: "Amanda Foster",
    role: "Marketing Lead",
    department: "Marketing",
    sales: 175000,
    performance: 85,
    avatar:
      "https://images.pexels.com/photos/1181690/pexels-photo-1181690.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
  },
  {
    id: "5",
    name: "James Wilson",
    role: "Customer Success",
    department: "Support",
    sales: 125000,
    performance: 90,
    avatar:
      "https://images.pexels.com/photos/1043474/pexels-photo-1043474.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
  },
];

export const topProducts: TopProduct[] = [
  {
    id: "1",
    name: "Wireless Bluetooth Headphones",
    category: "Electronics",
    price: 199.99,
    sold: 1250,
    revenue: 249875,
    stock: 85,
    image:
      "https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
    trend: "up",
  },
  {
    id: "2",
    name: "Smart Fitness Watch",
    category: "Wearables",
    price: 299.99,
    sold: 890,
    revenue: 266991,
    stock: 42,
    image:
      "https://images.pexels.com/photos/437037/pexels-photo-437037.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
    trend: "up",
  },
  {
    id: "3",
    name: "Premium Coffee Maker",
    category: "Home & Kitchen",
    price: 149.99,
    sold: 720,
    revenue: 107993,
    stock: 28,
    image:
      "https://images.pexels.com/photos/324028/pexels-photo-324028.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
    trend: "stable",
  },
  {
    id: "4",
    name: "Organic Cotton T-Shirt",
    category: "Clothing",
    price: 29.99,
    sold: 1850,
    revenue: 55483,
    stock: 156,
    image:
      "https://images.pexels.com/photos/1020585/pexels-photo-1020585.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
    trend: "up",
  },
  {
    id: "5",
    name: "Gaming Mechanical Keyboard",
    category: "Electronics",
    price: 129.99,
    sold: 650,
    revenue: 84494,
    stock: 73,
    image:
      "https://images.pexels.com/photos/2115256/pexels-photo-2115256.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1",
    trend: "down",
  },
];

export const revenueByCategory: RevenueData[] = [
  { name: "Electronics", value: 450000, color: "#3b82f6" },
  { name: "Clothing", value: 320000, color: "#10b981" },
  { name: "Home & Kitchen", value: 280000, color: "#f59e0b" },
  { name: "Books", value: 180000, color: "#ef4444" },
  { name: "Sports", value: 150000, color: "#8b5cf6" },
  { name: "Beauty", value: 120000, color: "#ec4899" },
];

export const dashboardStats = {
  totalRevenue: 2450000,
  totalOrders: 15420,
  totalCustomers: 8950,
  averageOrderValue: 158.95,
  conversionRate: 3.2,
  returnRate: 2.1,
};
