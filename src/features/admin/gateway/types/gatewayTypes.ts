import { Document } from "mongoose";

export interface IPaymentGateway extends Document {
  title: string;
  description: string;
  status: "active" | "inactive";
  type: "cod" | "bkash" | "sslcommerz";

  charge_option:
    | "full_payment"
    | "delivery_charge_only"
    | "percentage"
    | "fixed_amount";

  // SSLCommerz
  store_id?: string;
  store_password?: string;

  // bKash
  app_key?: string;
  app_secret?: string;
  username?: string;
  password?: string;

  // optional for percentage/fixed configs
  percentage_value?: number;
  fixed_amount?: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export interface IUpdateGatewayData {
  type: "cod" | "bkash" | "sslcommerz";
  status?: "active" | "inactive";
  charge_option?:
    | "full_payment"
    | "delivery_charge_only"
    | "percentage"
    | "fixed_amount";
  title?: string;
  description?: string;
  // bKash specific fields
  app_key?: string;
  app_secret?: string;
  username?: string;
  password?: string;
  // SSLCommerz specific fields
  store_id?: string;
  store_password?: string;
  // Charge option values
  percentage_value?: number;
  fixed_amount?: number;
}
