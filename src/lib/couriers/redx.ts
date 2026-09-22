import axios, { AxiosInstance } from "axios";
import { connectToDatabase } from "@/database/db";
import { CourierCredentialModel } from "@/features/admin/courier-credentials/schema/courierCredential.schema";
import {
  FraudCheckResult,
  RedxCredentials,
  RedXFraudResponse,
} from "@/features/admin/courier-credentials/types/courier-credential.types";
import { CourierAuthService, COURIER_HTTP_TIMEOUT_MS } from "./types";

const REDX_LOGIN_URL = "https://api.redx.com.bd/v4/auth/login";
const REDX_FRAUD_CHECK_URL = "https://redx.com.bd/api/redx_se/admin/parcel/customer-success-return-rate";

export class RedxService implements CourierAuthService {
  private client: AxiosInstance;
  private userId: string;
  private accessToken: string | null = null;
  private tokenExpiresAt: Date | null = null;

  constructor(userId: string) {
    this.userId = userId;
    this.client = axios.create({
      timeout: COURIER_HTTP_TIMEOUT_MS,
    });
  }

  async loadCredentials(): Promise<{ credentials: RedxCredentials; authData: any } | null> {
    await connectToDatabase();

    const record = await CourierCredentialModel.findOne({
      userId: this.userId,
      courier: "redx",
      isActive: true,
    }).lean();

    if (!record || typeof record !== "object" || Array.isArray(record)) return null;

    return {
      credentials: record.credentials as RedxCredentials,
      authData: record.authData,
    };
  }

  async saveAuthData(authData: any): Promise<void> {
    await connectToDatabase();

    await CourierCredentialModel.updateOne(
      {
        userId: this.userId,
        courier: "redx",
      },
      {
        $set: {
          authData,
        },
      }
    );
  }

  isAuthenticated(): boolean {
    if (!this.accessToken || !this.tokenExpiresAt) return false;
    return new Date() < this.tokenExpiresAt;
  }

  async login(): Promise<{ accessToken: string; expiresAt?: Date }> {
    const data = await this.loadCredentials();

    if (!data) {
      throw new Error("RedX credentials not found");
    }

    const { credentials } = data;

    try {
      const response = await this.client.post<{
        data?: { accessToken?: string };
      }>(
        REDX_LOGIN_URL,
        {
          phone: credentials.phone,
          password: credentials.password,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const token = response.data?.data?.accessToken;

      if (!token) {
        throw new Error("Invalid RedX login response: missing access token");
      }

      this.accessToken = token;

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      this.tokenExpiresAt = expiresAt;

      await this.saveAuthData({
        accessToken: token,
        expiresAt,
      });

      return {
        accessToken: token,
        expiresAt,
      };
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message;
        throw new Error(`RedX login failed: ${message}`);
      }
      throw error;
    }
  }

  async refreshAuthIfNeeded(): Promise<boolean> {
    if (this.isAuthenticated()) {
      return true;
    }

    const data = await this.loadCredentials();

    if (data?.authData?.accessToken && data?.authData?.expiresAt) {
      const expiresAt = new Date(data.authData.expiresAt);
      if (expiresAt > new Date()) {
        this.accessToken = data.authData.accessToken;
        this.tokenExpiresAt = expiresAt;
        return true;
      }
    }

    try {
      await this.login();
      return true;
    } catch {
      return false;
    }
  }

  async check(phone: string): Promise<FraudCheckResult> {
    await this.refreshAuthIfNeeded();

    if (!this.accessToken) {
      return {
        source: "redx",
        total: null,
        success: null,
        failed: null,
        risk: null,
        error: "Not authenticated",
      };
    }

    try {
      const normalizedPhone = phone.startsWith("0") ? "88" + phone : phone;

      const response = await this.client.get<RedXFraudResponse>(
        REDX_FRAUD_CHECK_URL,
        {
          params: {
            phoneNumber: normalizedPhone,
          },
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        }
      );

      const data = response.data?.data;

      if (!data) {
        return {
          source: "redx",
          total: null,
          success: null,
          failed: null,
          risk: null,
          error: "Invalid response format",
        };
      }

      const total = Number(data.totalParcels ?? 0) || 0;
      const success = Number(data.deliveredParcels ?? 0) || 0;
      const failed = total - success;

      return {
        source: "redx",
        total,
        success,
        failed,
        risk: null,
      };
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          try {
            await this.login();
            return await this.check(phone);
          } catch (retryError) {
            return {
              source: "redx",
              total: null,
              success: null,
              failed: null,
              risk: null,
              error: "Authentication failed after retry",
            };
          }
        }

        const errorMessage = error.response?.data?.message || error.message;

        if (errorMessage?.toLowerCase().includes("threshold hit")) {
          return {
            source: "redx",
            total: null,
            success: null,
            failed: null,
            risk: null,
            error: "Rate limit exceeded",
          };
        }

        return {
          source: "redx",
          total: null,
          success: null,
          failed: null,
          risk: null,
          error: errorMessage,
        };
      }

      return {
        source: "redx",
        total: null,
        success: null,
        failed: null,
        risk: null,
        error: error?.message || "Unknown error",
      };
    }
  }
}
