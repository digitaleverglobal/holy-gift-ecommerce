import { Document } from "mongoose";

export interface IPaymentGateway extends Document {
  title: string;
  description: string;
  status: "active" | "inactive";
  type: "sslcommerz" | "bkash";
  storeId?: string;
  storePassword?: string;
  appKey?: string;
  appSecret?: string;
  username?: string;
  password?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
