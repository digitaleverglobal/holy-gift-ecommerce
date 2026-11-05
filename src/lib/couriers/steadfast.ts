import axios, { AxiosInstance } from "axios";
import { connectToDatabase } from "@/database/db";
import { CourierCredentialModel } from "@/features/admin/courier-credentials/schema/courierCredential.schema";
import {
  FraudCheckResult,
  SteadfastCredentials,
  SteadfastFraudResponse,
} from "@/features/admin/courier-credentials/types/courier-credential.types";
import {
  CourierAuthService,
  SimpleCookieJar,
  extractCSRFToken,
  isHTMLResponse,
  getXSRFTokenFromCookies,
  COURIER_HTTP_TIMEOUT_MS,
} from "./types";
import {
  STEADFAST_API_BASE_URL,
  hasSteadfastApiKeys,
  parseSteadfastScore,
  toSteadfastPhone,
} from "./steadfastScore";
import type { SteadfastScoreResponse } from "@/features/admin/courier-credentials/types/courier-credential.types";

// Any well-formed number works for checking that the keys are accepted
const KEY_TEST_PHONE = "01700000000";

const STEADFAST_BASE_URL = "https://steadfast.com.bd";
const STEADFAST_LOGIN_PAGE_URL = `${STEADFAST_BASE_URL}/login`;
const STEADFAST_LOGIN_POST_URL = `${STEADFAST_BASE_URL}/login`;

const DEFAULT_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.5",
  "Accept-Encoding": "gzip, deflate, br",
  Connection: "keep-alive",
  "Upgrade-Insecure-Requests": "1",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
};

export class SteadfastService implements CourierAuthService {
  private client: AxiosInstance;
  private userId: string;
  private cookieJar: SimpleCookieJar;
  private csrfToken: string | null = null;
  private sessionExpiresAt: Date | null = null;

  constructor(userId: string) {
    this.userId = userId;
    this.cookieJar = new SimpleCookieJar();
    this.client = axios.create({
      timeout: COURIER_HTTP_TIMEOUT_MS,
      withCredentials: true,
    });

    this.client.interceptors.request.use((config) => {
      config.headers.set("Cookie", this.cookieJar.getCookieHeader());
      if (config.method === "get") {
        Object.entries(DEFAULT_HEADERS).forEach(([key, value]) => {
          config.headers.set(key, value);
        });
      }
      return config;
    });

    this.client.interceptors.response.use((response) => {
      const setCookieHeaders = response.headers["set-cookie"];
      if (setCookieHeaders) {
        if (Array.isArray(setCookieHeaders)) {
          setCookieHeaders.forEach((cookie) =>
            this.cookieJar.setCookie(cookie),
          );
        } else {
          this.cookieJar.setCookie(setCookieHeaders as string);
        }
      }
      return response;
    });
  }

  async loadCredentials(): Promise<{
    credentials: SteadfastCredentials;
    authData: any;
  } | null> {
    await connectToDatabase();

    const record = await CourierCredentialModel.findOne({
      userId: this.userId,
      courier: "steadfast",
      isActive: true,
    }).lean();

    if (!record || typeof record !== "object" || Array.isArray(record))
      return null;

    return {
      credentials: record.credentials as SteadfastCredentials,
      authData: record.authData,
    };
  }

  async saveAuthData(authData: any): Promise<void> {
    await connectToDatabase();

    const cookies = this.cookieJar.getAll();

    await CourierCredentialModel.updateOne(
      {
        userId: this.userId,
        courier: "steadfast",
      },
      {
        $set: {
          authData: {
            ...authData,
            cookies,
          },
        },
      },
    );
  }

  isAuthenticated(): boolean {
    if (!this.sessionExpiresAt || !this.csrfToken) return false;
    return new Date() < this.sessionExpiresAt;
  }

  /** GET /fraud_check/score/{phone} with the merchant API keys. */
  private fetchScore(credentials: SteadfastCredentials, phone: string) {
    return axios.get<SteadfastScoreResponse>(
      `${STEADFAST_API_BASE_URL}/fraud_check/score/${toSteadfastPhone(phone)}`,
      {
        timeout: COURIER_HTTP_TIMEOUT_MS,
        headers: {
          "Api-Key": credentials.apiKey!,
          "Secret-Key": credentials.secretKey!,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      },
    );
  }

  private apiErrorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 401 || status === 403) {
        return "Steadfast rejected the API key or secret key";
      }
      if (status === 429) {
        return "Steadfast rate limit reached; try again later";
      }
      return error.response?.data?.message || error.message;
    }
    return (error as Error)?.message || "Unknown error";
  }

  async login(): Promise<{ accessToken: string; expiresAt?: Date }> {
    const data = await this.loadCredentials();

    if (!data) {
      throw new Error("Steadfast credentials not found");
    }

    const { credentials } = data;

    // API keys: there is no session; a test call shows whether the keys work
    if (hasSteadfastApiKeys(credentials)) {
      try {
        await this.fetchScore(credentials, KEY_TEST_PHONE);
      } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        // 429 is counted per merchant, so the keys were accepted
        if (status !== 429) {
          throw new Error(`Steadfast API check failed: ${this.apiErrorMessage(error)}`);
        }
      }
      return { accessToken: "api-key" };
    }

    if (!credentials.email || !credentials.password) {
      throw new Error("Add the Steadfast API key and secret key");
    }

    this.cookieJar.clear();

    try {
      const loginPageResponse = await this.client.get(
        STEADFAST_LOGIN_PAGE_URL,
        {
          responseType: "text",
          headers: DEFAULT_HEADERS,
        },
      );

      const html = loginPageResponse.data as string;

      // First try to extract CSRF from HTML
      let csrfToken = extractCSRFToken(html);

      // If not found in HTML, try XSRF-TOKEN cookie
      if (!csrfToken) {
        const cookies = this.cookieJar.getAll();
        csrfToken = getXSRFTokenFromCookies(cookies);
      }

      if (!csrfToken) {
        console.error(
          "Steadfast login page HTML preview:",
          html.substring(0, 1000),
        );
        console.error("Steadfast cookies:", this.cookieJar.getAll());
        throw new Error(
          "Could not extract CSRF token from login page. The page structure may have changed.",
        );
      }

      this.csrfToken = csrfToken;

      // Build form data - Laravel apps typically use _token
      const formData = new URLSearchParams();
      formData.append("_token", csrfToken);
      formData.append("email", credentials.email!);
      formData.append("password", credentials.password!);

      const loginResponse = await this.client.post(
        STEADFAST_LOGIN_POST_URL,
        formData.toString(),
        {
          headers: {
            ...DEFAULT_HEADERS,
            "Content-Type": "application/x-www-form-urlencoded",
            Origin: STEADFAST_BASE_URL,
            Referer: `${STEADFAST_LOGIN_PAGE_URL}`,
          },
          responseType: "text",
          maxRedirects: 0,
          validateStatus: (status) => status < 400,
        },
      );
      console.log("Login res", loginResponse);
      const responseText = loginResponse.data as string;

      // Check if login was successful by looking for redirect or specific success indicators
      const status = loginResponse.status;
      const location = loginResponse.headers["location"];

      // 302 redirect usually means successful login
      if (status === 302 || status === 301) {
        if (location && !location.includes("/login")) {
          // Successful login - redirecting away from login page
          const expiresAt = new Date();
          expiresAt.setHours(expiresAt.getHours() + 2);

          this.sessionExpiresAt = expiresAt;

          await this.saveAuthData({
            csrfToken,
            cookies: this.cookieJar.getAll(),
            expiresAt,
          });

          return {
            accessToken: csrfToken,
            expiresAt,
          };
        }
      }

      if (isHTMLResponse(responseText)) {
        if (
          responseText.includes("Invalid credentials") ||
          responseText.includes("These credentials do not match our records") ||
          responseText.includes("credentials")
        ) {
          throw new Error("Invalid email or password");
        }
        throw new Error(
          "Login failed: returned HTML instead of redirect. Please check your credentials.",
        );
      }

      throw new Error("Login failed: unexpected response");
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message || error.message;
        throw new Error(`Steadfast login failed: ${message}`);
      }
      throw error;
    }
  }

  async refreshAuthIfNeeded(): Promise<boolean> {
    if (this.isAuthenticated()) {
      return true;
    }

    const data = await this.loadCredentials();

    if (
      data?.authData?.cookies &&
      data?.authData?.csrfToken &&
      data?.authData?.expiresAt
    ) {
      const expiresAt = new Date(data.authData.expiresAt);
      if (expiresAt > new Date()) {
        this.csrfToken = data.authData.csrfToken;
        this.sessionExpiresAt = expiresAt;

        const cookies = data.authData.cookies as Record<string, string>;
        Object.entries(cookies).forEach(([name, value]) => {
          this.cookieJar.setCookie(`${name}=${value}`);
        });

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
    const saved = await this.loadCredentials();
    if (saved && hasSteadfastApiKeys(saved.credentials)) {
      try {
        const response = await this.fetchScore(saved.credentials, phone);
        return parseSteadfastScore(response.data);
      } catch (error) {
        return {
          source: "steadfast",
          total: null,
          success: null,
          failed: null,
          risk: null,
          error: this.apiErrorMessage(error),
        };
      }
    }

    await this.refreshAuthIfNeeded();

    if (!this.csrfToken) {
      return {
        source: "steadfast",
        total: null,
        success: null,
        failed: null,
        risk: null,
        error: "Not authenticated",
      };
    }

    try {
      const url = `${STEADFAST_BASE_URL}/user/frauds/check/${phone}`;

      const response = await this.client.get<SteadfastFraudResponse>(url, {
        headers: {
          Accept: "application/json",
        },
      });

      const data = response.data;

      if (typeof data !== "object" || data === null) {
        if (isHTMLResponse(String(response.data))) {
          try {
            await this.login();
            return await this.check(phone);
          } catch (retryError) {
            return {
              source: "steadfast",
              total: null,
              success: null,
              failed: null,
              risk: null,
              error: "Session expired and re-login failed",
            };
          }
        }

        return {
          source: "steadfast",
          total: null,
          success: null,
          failed: null,
          risk: null,
          error: "Invalid response format",
        };
      }

      const delivered = data.total_delivered ?? 0;
      const cancelled = data.total_cancelled ?? 0;
      const total = delivered + cancelled;

      return {
        source: "steadfast",
        total,
        success: delivered,
        failed: cancelled,
        risk: null,
      };
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        const responseData = error.response?.data;

        if (typeof responseData === "string" && isHTMLResponse(responseData)) {
          try {
            await this.login();
            return await this.check(phone);
          } catch (retryError) {
            return {
              source: "steadfast",
              total: null,
              success: null,
              failed: null,
              risk: null,
              error: "Session expired and re-login failed",
            };
          }
        }

        const errorMessage = error.response?.data?.message || error.message;
        return {
          source: "steadfast",
          total: null,
          success: null,
          failed: null,
          risk: null,
          error: errorMessage,
        };
      }

      return {
        source: "steadfast",
        total: null,
        success: null,
        failed: null,
        risk: null,
        error: error?.message || "Unknown error",
      };
    }
  }
}
