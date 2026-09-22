import axios, { AxiosInstance } from "axios";
import { connectToDatabase } from "@/database/db";
import { CourierCredentialModel } from "@/features/admin/courier-credentials/schema/courierCredential.schema";
import {
  FraudCheckResult,
  PaperflyCredentials,
  PaperflyFraudResponse,
} from "@/features/admin/courier-credentials/types/courier-credential.types";
import { CourierAuthService, COURIER_HTTP_TIMEOUT_MS } from "./types";

const PAPERFLY_LOGIN_URL = "https://go-app.paperfly.com.bd/merchant/api/react/authentication/login_using_password.php";
const PAPERFLY_FRAUD_CHECK_URL = "https://go-app.paperfly.com.bd/merchant/api/react/smart-check/list.php";

export class PaperflyService implements CourierAuthService {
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

  async loadCredentials(): Promise<{ credentials: PaperflyCredentials; authData: any } | null> {
    await connectToDatabase();

    const record = await CourierCredentialModel.findOne({
      userId: this.userId,
      courier: "paperfly",
      isActive: true,
    }).lean();

    if (!record || typeof record !== "object" || Array.isArray(record)) return null;

    return {
      credentials: record.credentials as PaperflyCredentials,
      authData: record.authData,
    };
  }

  async saveAuthData(authData: any): Promise<void> {
    await connectToDatabase();

    await CourierCredentialModel.updateOne(
      {
        userId: this.userId,
        courier: "paperfly",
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
      throw new Error("Paperfly credentials not found");
    }

    const { credentials } = data;

    try {
      const response = await this.client.post<{ token?: string }>(
        PAPERFLY_LOGIN_URL,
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

      const token = response.data?.token;

      if (!token) {
        throw new Error("Invalid Paperfly login response: missing token");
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
        const status = error.response?.status;

        if (status === 500) {
          throw new Error("Paperfly service is temporarily unavailable");
        }

        throw new Error(`Paperfly login failed: ${message}`);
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
        source: "paperfly",
        total: null,
        success: null,
        failed: null,
        risk: null,
        error: "Not authenticated",
      };
    }

    try {
      const response = await this.client.post<PaperflyFraudResponse>(
        PAPERFLY_FRAUD_CHECK_URL,
        {
          search_text: phone,
          limit: 50,
          page: 1,
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      const records = response.data?.records || [];

      const risk: "low" | "high" = records.length > 0 ? "high" : "low";

      return {
        source: "paperfly",
        total: null,
        success: null,
        failed: null,
        risk,
      };
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const message = error.response?.data?.message || error.message;

        if (status === 401) {
          try {
            await this.login();
            return await this.check(phone);
          } catch (retryError) {
            return {
              source: "paperfly",
              total: null,
              success: null,
              failed: null,
              risk: null,
              error: "Authentication failed after retry",
            };
          }
        }

        if (status === 500) {
          return {
            source: "paperfly",
            total: null,
            success: null,
            failed: null,
            risk: null,
            error: "Paperfly service is temporarily unavailable",
          };
        }

        return {
          source: "paperfly",
          total: null,
          success: null,
          failed: null,
          risk: null,
          error: message,
        };
      }

      return {
        source: "paperfly",
        total: null,
        success: null,
        failed: null,
        risk: null,
        error: error?.message || "Unknown error",
      };
    }
  }
}
