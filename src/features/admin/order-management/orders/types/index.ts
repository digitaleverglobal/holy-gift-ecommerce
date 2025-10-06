export type OrderDetailsProps = {
  _id: string;
  order_status: string;
  invoice_id: string;
  name: string;
  phone: string;
  staff_note?: string;
  order_source: {
    _id: string;
    name: string;
  };
  customer: {
    _id: string;
    name: string;
    phone: string;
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
};

export type IOrderSelectorProps = {
  label: string;
  value: string;
};
export type IOrderStatusCount = {
  order_status: string;
  count: number;
};
