import "server-only";
import { integrationLog } from "@/integrations/core/logger";
import { SHOPIFY_API_VERSION } from "./config";
import { loadShopifyAccessToken } from "./credentials";
import { normalizeShopifyDomain } from "./safeShopDomain";

const MAX_RESPONSE_BYTES = 15 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 30_000;

interface GraphQLErrorShape {
  message: string;
  extensions?: { code?: string };
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: GraphQLErrorShape[];
  extensions?: unknown;
}

export class ShopifyAdminClient {
  constructor(
    private readonly connectedStoreId: string,
    private readonly shopDomain: string,
  ) {}

  async request<T>(query: string, variables: Record<string, unknown> = {}) {
    const domain = normalizeShopifyDomain(this.shopDomain);
    const endpoint = `https://${domain}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`;
    for (let attempt = 0; attempt < 3; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      const startedAt = Date.now();
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": await loadShopifyAccessToken(
              this.connectedStoreId,
            ),
          },
          body: JSON.stringify({ query, variables }),
          cache: "no-store",
          signal: controller.signal,
        });
        const contentLength = Number(
          response.headers.get("content-length") || 0,
        );
        if (contentLength > MAX_RESPONSE_BYTES) {
          throw new Error("Shopify API response is too large");
        }
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length > MAX_RESPONSE_BYTES) {
          throw new Error("Shopify API response is too large");
        }
        const body = JSON.parse(bytes.toString("utf8")) as GraphQLResponse<T>;
        if (response.status === 429 || response.status >= 500) {
          if (attempt < 2) {
            const retryAfter = Number(response.headers.get("retry-after") || 0);
            await new Promise((resolve) =>
              setTimeout(
                resolve,
                Math.max(1000, retryAfter * 1000 || 2 ** attempt * 1000),
              ),
            );
            continue;
          }
        }
        if (!response.ok) {
          throw new Error(
            `Shopify API request failed with HTTP ${response.status}`,
          );
        }
        if (body.errors?.length) {
          throw new Error(
            `Shopify GraphQL error: ${body.errors.map((error) => error.message).join("; ")}`,
          );
        }
        if (!body.data) throw new Error("Shopify GraphQL response has no data");
        integrationLog("shopify.api_request_succeeded", {
          store_id: this.connectedStoreId,
          api_version:
            response.headers.get("x-shopify-api-version") ||
            SHOPIFY_API_VERSION,
          duration_ms: Date.now() - startedAt,
        });
        return body.data;
      } finally {
        clearTimeout(timeout);
      }
    }
    throw new Error("Shopify API retry limit exceeded");
  }
}
