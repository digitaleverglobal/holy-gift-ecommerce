import axios, { AxiosInstance } from "axios";
import {
  findSharedCourierCredential,
  saveSharedCourierAuthData,
} from "./credentialStore";
import {
  FraudCheckResult,
  PathaoCredentials,
  PathaoFraudResponse,
} from "@/features/admin/courier-credentials/types/courier-credential.types";
import { hasPathaoApiCredentials } from "@/features/admin/courier-credentials/lib/pathaoCredentials";
import { CourierAuthService, COURIER_HTTP_TIMEOUT_MS } from "./types";

// Merchant website login (username/password only)
const PATHAO_LOGIN_URL = "https://merchant.pathao.com/api/v1/login";
// Official merchant API login (client id/secret + username/password)
const PATHAO_ISSUE_TOKEN_URL =
  "https://api-hermes.pathao.com/aladdin/api/v1/issue-token";
// Pathao's public API has no customer-history endpoint; this is the one the
// merchant panel uses
const PATHAO_FRAUD_CHECK_URL = "https://merchant.pathao.com/api/v1/user/success";

// Refresh a little before Pathao's own expiry
const EXPIRY_MARGIN_MS = 60 * 60 * 1000;

type LoginMethod = "api" | "merchant";

function failure(error: string): FraudCheckResult {
  return {
    source: "pathao",
    total: null,
    success: null,
    failed: null,
    risk: null,
    error,
  };
}

function isAuthRejection(error: unknown): boolean {
  return (
    axios.isAxiosError(error) &&
    (error.response?.status === 401 || error.response?.status === 403)
  );
}

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    return data?.message || error.message;
  }
  return (error as Error)?.message || "Unknown error";
}

export class PathaoService implements CourierAuthService {
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private tokenExpiresAt: Date | null = null;

  // Credentials are shared by the company (see credentialStore.ts)
  constructor() {
    this.client = axios.create({
      timeout: COURIER_HTTP_TIMEOUT_MS,
    });
  }

  async loadCredentials(): Promise<{ credentials: PathaoCredentials; authData: any } | null> {
    const record = await findSharedCourierCredential("pathao");

    if (!record || typeof record !== "object" || Array.isArray(record)) return null;

    return {
      credentials: record.credentials as PathaoCredentials,
      authData: record.authData,
    };
  }

  async saveAuthData(authData: any): Promise<void> {
    await saveSharedCourierAuthData("pathao", authData);
  }

  isAuthenticated(): boolean {
    if (!this.accessToken || !this.tokenExpiresAt) return false;
    return new Date() < this.tokenExpiresAt;
  }

  /** Official API token: POST /aladdin/api/v1/issue-token, grant_type password. */
  private async issueApiToken(
    credentials: PathaoCredentials,
  ): Promise<{ token: string; expiresAt: Date }> {
    const response = await this.client.post<{
      access_token?: string;
      expires_in?: number;
    }>(
      PATHAO_ISSUE_TOKEN_URL,
      {
        client_id: credentials.clientId,
        client_secret: credentials.clientSecret,
        grant_type: "password",
        username: credentials.username,
        password: credentials.password,
      },
      { headers: { "Content-Type": "application/json" } },
    );

    const token = response.data?.access_token;
    if (!token) {
      throw new Error("Invalid Pathao issue-token response: missing access_token");
    }

    const lifetimeMs = (response.data?.expires_in ?? 24 * 60 * 60) * 1000;
    const expiresAt = new Date(
      Date.now() + Math.max(lifetimeMs - EXPIRY_MARGIN_MS, lifetimeMs / 2),
    );
    return { token, expiresAt };
  }

  /** Merchant website login, valid for about a day. */
  private async merchantLogin(
    credentials: PathaoCredentials,
  ): Promise<{ token: string; expiresAt: Date }> {
    const response = await this.client.post<{ access_token?: string }>(
      PATHAO_LOGIN_URL,
      { username: credentials.username, password: credentials.password },
      { headers: { "Content-Type": "application/json" } },
    );

    const token = response.data?.access_token;
    if (!token) {
      throw new Error("Invalid Pathao login response: missing access_token");
    }

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);
    return { token, expiresAt };
  }

  /**
   * Logs in with the official API when client id/secret are saved, otherwise
   * (or when that fails, or when `method` says so) with the merchant login.
   */
  async login(
    method?: LoginMethod,
  ): Promise<{ accessToken: string; expiresAt?: Date; method: LoginMethod }> {
    const data = await this.loadCredentials();

    if (!data) {
      throw new Error("Pathao credentials not found");
    }

    const { credentials } = data;
    const useApi =
      method !== "merchant" && hasPathaoApiCredentials(credentials);

    let result: { token: string; expiresAt: Date } | null = null;
    let used: LoginMethod = "merchant";
    let apiError: string | null = null;

    if (useApi) {
      try {
        result = await this.issueApiToken(credentials);
        used = "api";
      } catch (error) {
        apiError = errorMessage(error);
        if (method === "api") {
          throw new Error(`Pathao API login failed: ${apiError}`);
        }
      }
    }

    if (!result) {
      try {
        result = await this.merchantLogin(credentials);
        used = "merchant";
      } catch (error) {
        const message = errorMessage(error);
        throw new Error(
          apiError
            ? `Pathao login failed. API: ${apiError}. Merchant login: ${message}`
            : `Pathao login failed: ${message}`,
        );
      }
    }

    this.accessToken = result.token;
    this.tokenExpiresAt = result.expiresAt;

    await this.saveAuthData({
      accessToken: result.token,
      expiresAt: result.expiresAt,
    });

    return { accessToken: result.token, expiresAt: result.expiresAt, method: used };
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

  private async fetchSuccess(phone: string): Promise<FraudCheckResult> {
    const response = await this.client.post<PathaoFraudResponse>(
      PATHAO_FRAUD_CHECK_URL,
      { phone },
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const customer = response.data?.data?.customer;
    if (!customer) return failure("Invalid response format");

    const total = customer.total_delivery ?? 0;
    const success = customer.successful_delivery ?? 0;
    return {
      source: "pathao",
      total,
      success,
      failed: total - success,
      risk: null,
    };
  }

  async check(phone: string): Promise<FraudCheckResult> {
    await this.refreshAuthIfNeeded();

    if (!this.accessToken) return failure("Not authenticated");

    try {
      return await this.fetchSuccess(phone);
    } catch (error) {
      if (!isAuthRejection(error)) return failure(errorMessage(error));
    }

    // Token rejected: log in again once. The merchant login is the one the
    // rating endpoint is known to accept, so it is used for the retry.
    try {
      await this.login("merchant");
      return await this.fetchSuccess(phone);
    } catch {
      return failure("Authentication failed after retry");
    }
  }

  /**
   * For the settings page: logs in and makes one real rating request, so it
   * shows whether Pathao accepts the token for ratings, not just the login.
   */
  async testConnection(): Promise<{ message: string; expiresAt?: Date }> {
    const data = await this.loadCredentials();
    if (!data) throw new Error("Pathao credentials not found");

    const methods: LoginMethod[] = hasPathaoApiCredentials(data.credentials)
      ? ["api", "merchant"]
      : ["merchant"];
    const problems: string[] = [];

    for (const method of methods) {
      try {
        const login = await this.login(method);
        await this.fetchSuccess("01700000000");
        return {
          message:
            method === "api"
              ? "Connected to Pathao with the client ID and secret"
              : problems.length
                ? `Connected to Pathao with the merchant login. The client ID did not work: ${problems[0]}`
                : "Connected to Pathao with the merchant login",
          expiresAt: login.expiresAt,
        };
      } catch (error) {
        const label = method === "api" ? "client ID" : "merchant login";
        problems.push(
          isAuthRejection(error)
            ? `ratings rejected the ${label} token`
            : errorMessage(error),
        );
      }
    }

    throw new Error(problems.join("; "));
  }
}
