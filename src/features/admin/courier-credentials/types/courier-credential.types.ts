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

/**
 * username/password is the merchant login (email). With clientId/clientSecret
 * set, the token comes from Pathao's official issue-token API instead of the
 * merchant website login; that API needs the username/password as well.
 */
export interface PathaoCredentials {
  username: string;
  password: string;
  clientId?: string;
  clientSecret?: string;
}

/**
 * Merchant API keys are used for the fraud check when set; email/password is
 * the older merchant-panel login, kept as a fallback.
 */
export interface SteadfastCredentials {
  apiKey?: string;
  secretKey?: string;
  /** Saved for reference; the score API only needs Api-Key + Secret-Key. */
  authToken?: string;
  email?: string;
  password?: string;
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
  // Steadfast score API only; null means unknown, not 0
  deliveryRatio?: number | null;
  cancellationRatio?: number | null;
  volumeRange?: string | null;
  totalReports?: number | null;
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

/** GET /fraud_check/score/{phone} on the merchant API */
export interface SteadfastScoreResponse {
  status?: number;
  phone?: string;
  delivery_ratio: number | null;
  cancellation_ratio: number | null;
  volume_band?: string | null;
  volume_range: string | null;
  delivered_count: number | null;
  cancelled_count: number | null;
  total_reports?: number | null;
  fraud_categories?: Record<string, number> | unknown[];
  scoring_disabled?: boolean;
  doubtful_reports?: boolean;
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
