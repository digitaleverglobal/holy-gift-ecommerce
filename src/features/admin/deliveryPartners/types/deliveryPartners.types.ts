import mongoose, { type Document, Model, Types } from "mongoose";

export type DeliveryPartnerName = "Steadfast Delivery" | "Redx" | "Pathao";
export type PartnerCode = "STEADFAST" | "REDX" | "PATHAO";

// Delivery Partner Account - for multiple accounts per partner
export interface IDeliveryPartnerAccount {
  _id: Types.ObjectId;
  account_name: string;
  account_label?: string;
  is_active: boolean;
  partner_type: PartnerCode;

  // Steadfast fields
  api_key?: string;
  secret_key?: string;
  // Webhook auth token from the Steadfast panel; Steadfast sends it back as
  // Authorization: Bearer <token> on every webhook
  auth_token?: string;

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
  // Pathao webhook: we generate webhook_secret and Pathao sends it back in
  // X-PATHAO-Signature; webhook_integration_secret is copied from the Pathao
  // panel and echoed in the X-Pathao-Merchant-Webhook-Integration-Secret header.
  webhook_secret?: string;
  webhook_integration_secret?: string;
  // Pathao OAuth tokens, cached so every request does not issue a new token.
  oauth_access_token?: string;
  oauth_refresh_token?: string;
  oauth_token_expires_at?: Date;

  created_at: Date;
  updated_at: Date;
}

export interface IDeliveryPartner extends Document {
  _id: mongoose.Types.ObjectId;
  name: DeliveryPartnerName;
  description: string;
  icon?: string;
  is_active: boolean;
  partner_code: PartnerCode;
  accounts: IDeliveryPartnerAccount[];

  // Legacy fields - kept for backward compatibility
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

  created_at: Date;
  updated_at: Date;
}

// Static methods interface
export interface IDeliveryPartnerModel extends Model<IDeliveryPartner> {
  findByName(name: string): Promise<IDeliveryPartner | null>;
  findActive(): Promise<IDeliveryPartner[]>;
  getActiveAccountsByPartnerCode(partnerCode: string): Promise<IDeliveryPartner | null>;
  getAccountById(partnerCode: string, accountId: string): Promise<IDeliveryPartner | null>;
  getPartnerStats(): Promise<
    Array<{
      name: DeliveryPartnerName;
      count: number;
      active_count: number;
      total_accounts: number;
      active_accounts: number;
    }>
  >;
}

// Frontend types for delivery partner account
export interface DeliveryPartnerAccount {
  id: string;
  account_name: string;
  account_label?: string;
  is_active: boolean;

  // Steadfast fields
  api_key?: string;
  secret_key?: string;
  auth_token?: string;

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
  webhook_secret?: string;
  webhook_integration_secret?: string;

  created_at: string;
  updated_at: string;
}

export interface DeliveryPartnerResponse {
  id: string;
  name: DeliveryPartnerName;
  description: string;
  icon?: string;
  is_active: boolean;
  partner_code: PartnerCode;
  accounts: DeliveryPartnerAccount[];

  // Legacy fields - kept for backward compatibility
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
    total_accounts: number;
    active_accounts: number;
  }>;
}

//akib added this type

export interface DeliveryPartner {
  _id: string;
  name: DeliveryPartnerName;
  description: string;
  icon?: string;
  is_active: boolean;
  partner_code: PartnerCode;
  accounts: DeliveryPartnerAccount[];

  // Legacy fields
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

export interface DeliveryPartnerListResponse {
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

// Types for account management
export interface CreateDeliveryPartnerAccountData {
  account_name: string;
  account_label?: string;
  is_active?: boolean;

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
}

export interface UpdateDeliveryPartnerAccountData {
  account_name?: string;
  account_label?: string;
  is_active?: boolean;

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
