export interface ICustomerTag {
  _id?: string;
  name: string;
  description?: string;
  is_active: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface ICustomerTagResponse {
  success: boolean;
  data: ICustomerTag[];
  message?: string;
}
