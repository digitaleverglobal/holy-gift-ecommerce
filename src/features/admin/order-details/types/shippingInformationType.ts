export interface IOrderSource {
  _id: string;
  name: string;
  is_active: boolean;
}

export interface ICustomerTag {
  _id: string;
  name: string;
  is_active: boolean;
}

export interface IOrderTag {
  _id: string;
  name: string;
  is_active: boolean;
}

export interface DropdownData {
  orderSources: IOrderSource[];
  customerTags: ICustomerTag[];
  orderTags: IOrderTag[];
}

export interface ShippingInformationCardRef {
  getPendingChanges: () => {
    customer: {
      name: string;
      phone: string;
      alternativePhone: string;
      email: string;
      dateOfBirth?: string;
    };
    shippingAddress: {
      address: string;
      district: string;
      thana: string;
    };
    tags: {
      orderTag: string;
      customerTag: string;
    };
    orderSource: string;
  };
}

export interface ShippingInformationProps {
  customer: {
    name: string;
    phone: string;
    alternativePhone?: string;
    email?: string;
    dateOfBirth?: string;
  };
  shippingAddress: {
    address: string;
    district: string;
    thana?: string;
  };
  tags: {
    orderTag?: string;
    customerTag?: string;
  };
  orderSource?: string;
  totalOrders?: number;
  completedDelivered?: number;
  /** The linked Customer document's _id — used to look up their completed orders. */
  customerId?: string | null;
  /** Order _id; enables the Pathao location picker under the address. */
  orderId?: string;
  pathaoLocation?: {
    city_id: number;
    city_name: string;
    zone_id: number;
    zone_name: string;
    area_id: number | null;
    area_name: string;
  } | null;
  dropdownData: DropdownData;
  onUpdate?: (updates: {
    customer?: Partial<ShippingInformationProps["customer"]>;
    shippingAddress?: Partial<ShippingInformationProps["shippingAddress"]>;
    tags?: Partial<ShippingInformationProps["tags"]>;
    orderSource?: string;
  }) => void;
  onChange?: () => void; // Callback to notify parent of any changes
}
