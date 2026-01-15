import { Model } from "mongoose";

// Role-specific mobile login setting - supports both legacy roles and dynamic custom roles
export interface RoleMobileLoginSetting {
  _id?: string; // Optional MongoDB _id for the setting itself
  role_id?: string; // Reference to Role model (for custom roles)
  role?: "admin" | "superadmin"; // Legacy role field for backwards compatibility
  enabled: boolean;
  // Populated role info when fetched from API
  roleInfo?: {
    _id: string;
    role_name: string;
    slug: string;
    status: string;
  };
}

// Role data for the UI
export interface RoleData {
  _id: string;
  role_name: string;
  slug: string;
  status: "active" | "inactive";
}

export interface SystemSettingsData {
  _id: string;
  mobile_login_enabled: boolean;
  // Role-based mobile login settings
  use_role_based_mobile_login: boolean;
  role_mobile_login_settings: RoleMobileLoginSetting[];
  updatedBy?: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface UpdateSystemSettingsForm {
  mobile_login_enabled: boolean;
  use_role_based_mobile_login: boolean;
  role_mobile_login_settings: RoleMobileLoginSetting[];
}

export interface SystemSettingsApiResponse {
  success: boolean;
  data?: SystemSettingsData;
  message?: string;
}

// Type for the model with static methods
export interface ISystemSettingsModel extends Model<any> {
  getCurrentSettings(): Promise<any>;
}
