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
    };
    shippingAddress: {
      address: string;
      district: string;
      city: string;
      thana: string;
      area_village: string;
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
  };
  shippingAddress: {
    address: string;
    district: string;
    city?: string;
    thana?: string;
    area_village?: string;
  };
  tags: {
    orderTag?: string;
    customerTag?: string;
  };
  orderSource?: string;
  totalOrders?: number;
  completedDelivered?: number;
  dropdownData: DropdownData;
  onUpdate?: (updates: {
    customer?: Partial<ShippingInformationProps["customer"]>;
    shippingAddress?: Partial<ShippingInformationProps["shippingAddress"]>;
    tags?: Partial<ShippingInformationProps["tags"]>;
    orderSource?: string;
  }) => void;
  onChange?: () => void; // Callback to notify parent of any changes
}
