import axios, { AxiosInstance } from "axios";
import { connectToDatabase } from "@/database/db";
import { CourierCredentialModel } from "@/features/admin/courier-credentials/schema/courierCredential.schema";
import {
  FraudCheckResult,
  PathaoCredentials,
  PathaoFraudResponse,
} from "@/features/admin/courier-credentials/types/courier-credential.types";
import { CourierAuthService, COURIER_HTTP_TIMEOUT_MS } from "./types";

const PATHAO_LOGIN_URL = "https://merchant.pathao.com/api/v1/login";
const PATHAO_FRAUD_CHECK_URL = "https://merchant.pathao.com/api/v1/user/success";

export class PathaoService implements CourierAuthService {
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

  async loadCredentials(): Promise<{ credentials: PathaoCredentials; authData: any } | null> {
    await connectToDatabase();

    const record = await CourierCredentialModel.findOne({
      userId: this.userId,
      courier: "pathao",
      isActive: true,
    }).lean();

    if (!record || typeof record !== "object" || Array.isArray(record)) return null;

    return {
      credentials: record.credentials as PathaoCredentials,
      authData: record.authData,
    };
  }

  async saveAuthData(authData: any): Promise<void> {
    await connectToDatabase();

    await CourierCredentialModel.updateOne(
      {
        userId: this.userId,
        courier: "pathao",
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
      throw new Error("Pathao credentials not found");
    }

    const { credentials } = data;

    try {
      const response = await this.client.post<{ access_token?: string }>(
        PATHAO_LOGIN_URL,
        {
          username: credentials.username,
          password: credentials.password,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const token = response.data?.access_token;

      if (!token) {
        throw new Error("Invalid Pathao login response: missing access_token");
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
        throw new Error(`Pathao login failed: ${message}`);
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
        source: "pathao",
        total: null,
        success: null,
        failed: null,
        risk: null,
        error: "Not authenticated",
      };
    }

    try {
      const response = await this.client.post<PathaoFraudResponse>(
        PATHAO_FRAUD_CHECK_URL,
        {
          phone,
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      const customer = response.data?.data?.customer;

      if (!customer) {
        return {
          source: "pathao",
          total: null,
          success: null,
          failed: null,
          risk: null,
          error: "Invalid response format",
        };
      }

      const total = customer.total_delivery ?? 0;
      const success = customer.successful_delivery ?? 0;
      const failed = total - success;

      return {
        source: "pathao",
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
              source: "pathao",
              total: null,
              success: null,
              failed: null,
              risk: null,
              error: "Authentication failed after retry",
            };
          }
        }

        const errorMessage = error.response?.data?.message || error.message;
        return {
          source: "pathao",
          total: null,
          success: null,
          failed: null,
          risk: null,
          error: errorMessage,
        };
      }

      return {
        source: "pathao",
        total: null,
        success: null,
        failed: null,
        risk: null,
        error: error?.message || "Unknown error",
      };
    }
  }
}
