export interface ICancelReason {
  _id?: string;
  name: string;
  description?: string;
  is_active: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
