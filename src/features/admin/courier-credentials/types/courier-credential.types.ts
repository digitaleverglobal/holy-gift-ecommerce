import { Types } from "mongoose";

export type CourierType = "pathao" | "steadfast" | "redx" | "paperfly";

export interface ICourierCredential {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  courier: CourierType;
  credentials: CourierCredentials;
  authData: CourierAuthData;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type CourierCredentials =
  | PathaoCredentials
  | SteadfastCredentials
  | RedxCredentials
  | PaperflyCredentials;

export interface PathaoCredentials {
  username: string;
  password: string;
}

export interface SteadfastCredentials {
  email: string;
  password: string;
}

export interface RedxCredentials {
  phone: string;
  password: string;
}

export interface PaperflyCredentials {
  username: string;
  password: string;
}

export interface CourierAuthData {
  accessToken?: string;
  cookies?: Record<string, string>;
  csrfToken?: string;
  expiresAt?: Date;
  lastAuthenticatedAt?: Date;
}

export interface FraudCheckResult {
  source: string;
  total: number | null;
  success: number | null;
  failed: number | null;
  risk: "low" | "high" | null;
  error?: string;
}

export interface PathaoFraudResponse {
  data?: {
    customer?: {
      total_delivery: number;
      successful_delivery: number;
    };
  };
}

export interface SteadfastFraudResponse {
  total_delivered: number;
  total_cancelled: number;
}

export interface RedXFraudResponse {
  data?: {
    totalParcels: number;
    deliveredParcels: number;
  };
}

export interface PaperflyFraudResponse {
  records: Array<unknown>;
}

export interface CourierService {
  login(): Promise<void>;
  check(phone: string): Promise<FraudCheckResult>;
  refreshAuthIfNeeded(): Promise<boolean>;
  isAuthenticated(): boolean;
}
