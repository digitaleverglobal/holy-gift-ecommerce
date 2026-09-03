import "server-only";
import {
  integrationErrorContext,
  integrationLog,
} from "@/integrations/core/logger";
import { assertSafePublicStoreUrl } from "./safeStoreUrl";

const MAX_RESPONSE_BYTES = 10 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 30_000;

export interface WooCredentials {
  consumerKey: string;
  consumerSecret: string;
}

export interface WooResponse<T> {
  data: T;
  headers: Headers;
  status: number;
}

export class WooCommerceClient {
  constructor(
    private readonly storeUrl: string,
    private readonly credentials: WooCredentials,
  ) {}

  async get<T>(
    path: string,
    query?: Record<string, string | number | boolean>,
  ) {
    return this.request<T>("GET", path, undefined, query);
  }

  async post<T>(path: string, body: unknown) {
    return this.request<T>("POST", path, body);
  }

  async put<T>(path: string, body: unknown) {
    return this.request<T>("PUT", path, body);
  }

  async delete<T>(
    path: string,
    query?: Record<string, string | number | boolean>,
  ) {
    return this.request<T>("DELETE", path, undefined, query);
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    query?: Record<string, string | number | boolean>,
  ): Promise<WooResponse<T>> {
    const startedAt = Date.now();
    const safeOrigin = await assertSafePublicStoreUrl(this.storeUrl);
    const relativePath = path.replace(/^\/+/, "");
    let url = new URL(`/wp-json/wc/v3/${relativePath}`, safeOrigin);
    for (const [key, value] of Object.entries(query || {})) {
      url.searchParams.set(key, String(value));
    }

    for (let redirectCount = 0; redirectCount <= 3; redirectCount++) {
      await assertSafePublicStoreUrl(url.origin);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      let response: Response;
      try {
        response = await fetch(url, {
          method,
          headers: {
            Accept: "application/json",
            Authorization: `Basic ${Buffer.from(
              `${this.credentials.consumerKey}:${this.credentials.consumerSecret}`,
            ).toString("base64")}`,
            ...(body === undefined
              ? {}
              : { "Content-Type": "application/json" }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
          cache: "no-store",
          redirect: "manual",
          signal: controller.signal,
        });
      } catch (error) {
        integrationLog(
          "woocommerce.api_request_failed",
          {
            method,
            store_origin: safeOrigin,
            resource: relativePath,
            duration_ms: Date.now() - startedAt,
            ...integrationErrorContext(error),
          },
          "error",
        );
        throw error;
      } finally {
        clearTimeout(timeout);
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location || redirectCount === 3) {
          throw new Error("WooCommerce API returned an invalid redirect");
        }
        const redirected = new URL(location, url);
        await assertSafePublicStoreUrl(redirected.origin);
        integrationLog("woocommerce.api_redirect_followed", {
          method,
          store_origin: safeOrigin,
          resource: relativePath,
          status: response.status,
          redirect_number: redirectCount + 1,
        });
        url = redirected;
        continue;
      }

      const contentLength = Number(response.headers.get("content-length") || 0);
      if (contentLength > MAX_RESPONSE_BYTES) {
        throw new Error("WooCommerce API response is too large");
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > MAX_RESPONSE_BYTES) {
        throw new Error("WooCommerce API response is too large");
      }

      let data: unknown = null;
      if (bytes.length) {
        try {
          data = JSON.parse(bytes.toString("utf8"));
        } catch {
          throw new Error(
            `WooCommerce API returned invalid JSON (${response.status})`,
          );
        }
      }
      if (!response.ok) {
        const apiMessage =
          typeof data === "object" && data && "message" in data
            ? String((data as { message: unknown }).message)
            : `HTTP ${response.status}`;
        integrationLog(
          "woocommerce.api_response_failed",
          {
            method,
            store_origin: safeOrigin,
            resource: relativePath,
            status: response.status,
            duration_ms: Date.now() - startedAt,
            api_message: apiMessage.slice(0, 500),
          },
          "error",
        );
        throw new Error(`WooCommerce API request failed: ${apiMessage}`);
      }
      integrationLog("woocommerce.api_request_succeeded", {
        method,
        store_origin: safeOrigin,
        resource: relativePath,
        status: response.status,
        duration_ms: Date.now() - startedAt,
      });
      return {
        data: data as T,
        headers: response.headers,
        status: response.status,
      };
    }

    throw new Error("WooCommerce API redirect limit exceeded");
  }
}
