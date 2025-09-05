export interface IOrderSource {
  _id?: string;
  name: string;
  description?: string;
  is_active: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface IOrderSourceResponse {
  success: boolean;
  data: IOrderSource[];
  message?: string;
}
