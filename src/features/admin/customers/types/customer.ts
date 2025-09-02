import { DateRange } from "react-day-picker";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  joinDate: string;
  totalOrders: number;
  deliveredOrders: number;
  completedOrders: number;
  successRate: number;
  orderedProducts: string[];
  tags: string[];
  notes: string;
  address: string;
  district: string;
  lastOrderDate: string;
  customerType: "new" | "repeated";
}

export interface FilterOptions {
  customerCreateTime: string;
  lastOrderRange: string;
  orderCountRange: string;
  minimumOrders: string;
  orderStatus: string;
  productList: string;
  courierSuccessRate: string;
  customerType: string;
  tag: string;
  district: string;
  orderAmountMin: string;
  orderRelation: string;
  customerCreateDateRange?: DateRange;
  lastOrderDateRange?: DateRange;
  orderCountDateRange?: DateRange;
}
