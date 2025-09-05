export interface IOrderTag {
  _id?: string;
  name: string;
  description?: string;
  is_active: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface IOrderTagResponse {
  success: boolean;
  data: IOrderTag[];
  message?: string;
}
