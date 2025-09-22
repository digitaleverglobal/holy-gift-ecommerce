import mongoose, { type Document, Model } from "mongoose";

export type DeliveryPartnerName = "Steadfast Delivery" | "Redx" | "Pathao";

export interface IDeliveryPartner extends Document {
  _id: mongoose.Types.ObjectId;
  name: DeliveryPartnerName;
  description: string;
  icon?: string;
  is_active: boolean;
  partner_code: "STEADFAST" | "REDX" | "PATHAO";

  // Steadfast fields
  api_key?: string;
  secret_key?: string;

  // Redx fields
  sandbox?: boolean;
  access_token?: string;

  // Pathao fields
  test_store_id?: string;
  store_id?: string;
  client_id?: string;
  client_secret?: string;
  username?: string;
  password?: string;

  created_at: Date;
  updated_at: Date;
}

// Static methods interface
export interface IDeliveryPartnerModel extends Model<IDeliveryPartner> {
  findByName(name: string): Promise<IDeliveryPartner | null>;
  findActive(): Promise<IDeliveryPartner[]>;
  getPartnerStats(): Promise<
    Array<{
      name: DeliveryPartnerName;
      count: number;
      active_count: number;
    }>
  >;
}

export interface DeliveryPartnerResponse {
  id: string;
  name: DeliveryPartnerName;
  description: string;
  icon?: string;
  is_active: boolean;

  // Conditional fields based on partner type
  api_key?: string;
  secret_key?: string;
  sandbox?: boolean;
  access_token?: string;
  test_store_id?: string;
  store_id?: string;
  client_id?: string;
  client_secret?: string;
  username?: string;
  password?: string;

  created_at: string;
  updated_at: string;
}

export interface DeliveryPartnerSummary {
  total_partners: number;
  active_partners: number;
  inactive_partners: number;
  recent_partners: number;
  partners_by_type: Array<{
    name: DeliveryPartnerName;
    count: number;
    active_count: number;
  }>;
}

//akib added this type

export interface DeliveryPartner {
  _id: string;
  name: DeliveryPartnerName;
  description: string;
  icon?: string;
  is_active: boolean;

  // Steadfast fields
  api_key?: string;
  secret_key?: string;

  // Redx fields
  sandbox?: boolean;
  access_token?: string;

  // Pathao fields
  test_store_id?: string;
  store_id?: string;
  client_id?: string;
  client_secret?: string;
  username?: string;
  password?: string;

  created_at: string;
  updated_at: string;
}

export interface DeliveryPartnerResponse {
  success: boolean;
  data: {
    delivery_partners: DeliveryPartner[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      name: string | null;
      is_active: boolean | null;
    };
  };
  timestamp: string;
}

export interface CreateDeliveryPartnerData {
  name: DeliveryPartnerName;
  description: string;
  icon?: string;
  is_active: boolean;

  // Conditional fields based on partner type
  api_key?: string;
  secret_key?: string;
  sandbox?: boolean;
  access_token?: string;
  test_store_id?: string;
  store_id?: string;
  client_id?: string;
  client_secret?: string;
  username?: string;
  password?: string;
}
export interface DeliveryCharge {
  _id: string;
  location: "inside_dhaka" | "outside_dhaka";
  amount: number;
  refundable: boolean;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface DeliveryChargeResponse {
  success: boolean;
  data: DeliveryCharge[];
  message: string;
  timestamp: string;
}

export interface UpdateDeliveryChargeData {
  location?: "inside_dhaka" | "outside_dhaka";
  amount?: number;
  refundable?: boolean;
  status?: "active" | "inactive";
}
