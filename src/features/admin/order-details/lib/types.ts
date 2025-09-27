// API response interfaces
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

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}
