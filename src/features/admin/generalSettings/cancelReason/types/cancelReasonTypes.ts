export interface ICancelReason {
  _id?: string;
  name: string;
  description?: string;
  is_active: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface ICancelReasonResponse {
  success: boolean;
  data: ICancelReason[];
  message?: string;
}
