export type OrderDetailsProps = {
  _id: string;
  order_status: string;
  invoice_id: string;
  name: string;
  phone: string;
  is_duplicate: boolean;
  // staff_note?: string;
  staff_note: {
    content: string;
    createdAt: Date;
    created_by: boolean;
    _id: string;
  };
  order_source: {
    _id: string;
    name: string;
  };
  customer: {
    _id: string;
    name: string;
    phone: string;
    completed_orders?: number;
    cancelled_orders?: number;
  };
  activity_log: {
    _id: string;
    action_type: string;
    entity_type: string;
    entity_id: string;
    description: string;
    created_at: string;
    admin_details: {
      _id: string;
      email: string;
      role: string;
      name: string;
    };
  };
  items: {
    product_variant_id: {
      id: string;
      name: string;
      SKU: string;
      special_price: number;
      regular_price: number;
      stock: number;
      product_id: {
        id: string;
        title: string;
      };
    };
    quantity: number;
  }[];
  grand_total: number;
  courier: string;
  shipping_address: string;
  subtotal: number;
  paid_amount: number;
  shipping_charge: number;
  tax: number;
  discount_amount: number;
  courier_history: {
    total_parcels: number;
    total_delivered: number;
    total_cancel: number;
  } | null;

  due_amount: number;
  created_by: {
    _id: string;
    name: string;
    email: string;
  };
  assigned_to?: {
    _id: string;
    name: string;
    email: string;
  };
  assign_by?: {
    _id: string;
    name: string;
    email: string;
  };
  assigned_at?: Date;
  createdAt: Date;
  updatedAt: Date;
  is_printed?: boolean;
  printed_at?: Date;
  printed_by?: string | { _id: string; name: string; email: string };
};

export type IOrderSelectorProps = {
  label: string;
  value: string;
};
export type IOrderStatusCount = {
  order_status: string;
  count: number;
};
export interface IOrderSource {
  name: string;
  description?: string;
  is_active: boolean;
  is_default: boolean;
  createdAt: Date;
  updatedAt: Date;
  count: number;
  id: string;
}
export interface IEmployeeOrderCount {
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  employeeImage?: string;
  orderCount: number;
  assignedAt?: Date;
  _id: string;
}
export interface IDistrictOrderCount {
  district: string;
  orderCount: number;
  _id: string;
  totalRevenue: number;
  averageOrderValue: number;
}

export interface ICourierStatusCount {
  status: string;
  statusLabel: string;
  orderCount: number;
  totalValue: number;
  averageOrderValue: number;
}
