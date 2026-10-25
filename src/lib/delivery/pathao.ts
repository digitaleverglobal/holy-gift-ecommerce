import "server-only";
import axios, { type AxiosError } from "axios";
import mongoose from "mongoose";
import { connectToDatabase } from "@/database/db";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import type { IDeliveryPartnerAccount } from "@/features/admin/deliveryPartners/types/deliveryPartners.types";

const PATHAO_BASE_URLS = {
  live: "https://api-hermes.pathao.com",
  sandbox: "https://courier-api-sandbox.pathao.com",
} as const;

// Refresh the cached token this long before Pathao says it expires.
const TOKEN_REFRESH_MARGIN_MS = 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 30_000;

export const PATHAO_DELIVERY_TYPES = { normal: 48, onDemand: 12 } as const;
export const PATHAO_ITEM_TYPES = { document: 1, parcel: 2 } as const;
export const PATHAO_DEFAULT_ITEM_WEIGHT = 0.5;

export interface PathaoOrderRequest {
  store_id: number;
  merchant_order_id?: string;
  recipient_name: string;
  // Optional: Pathao derives them from the address when omitted. Never send null.
  recipient_city?: number;
  recipient_zone?: number;
  recipient_area?: number;
  recipient_phone: string;
  recipient_secondary_phone?: string;
  recipient_address: string;
  delivery_type: number;
  item_type: number;
  special_instruction?: string;
  item_quantity: number;
  item_weight: number;
  item_description?: string;
  amount_to_collect: number;
}

export interface PathaoCity {
  city_id: number;
  city_name: string;
}

export interface PathaoZone {
  zone_id: number;
  zone_name: string;
}

export interface PathaoArea {
  area_id: number;
  area_name: string;
  home_delivery_available?: boolean;
  pickup_available?: boolean;
}

export interface PathaoCreatedOrder {
  consignment_id: string;
  merchant_order_id?: string;
  order_status: string;
  delivery_fee: number;
}

/**
 * Shape of GET /aladdin/api/v1/orders/{consignment_id}. Only the fields the
 * status sync needs are typed; Pathao returns more.
 */
export interface PathaoOrderInfo {
  consignment_id: string;
  order_status?: string;
  updated_at?: string;
  delivery_fee?: number;
  collected_amount?: number;
  invoice_id?: string;
  reason?: string;
}

/**
 * `uncertain` is true when Pathao may have created the parcel even though we
 * did not get a usable answer (timeout, network error, 5xx). The caller must
 * not let the order be resent immediately in that case.
 */
export class PathaoApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly uncertain: boolean,
    readonly errors?: Record<string, string[] | string>,
  ) {
    super(message);
    this.name = "PathaoApiError";
  }
}

interface TokenResponse {
  token_type: string;
  expires_in: number;
  access_token: string;
  refresh_token: string;
}

function trimmed(value?: string | null) {
  return typeof value === "string" ? value.trim() : "";
}

/** Bangladeshi mobile number as the 11 digits Pathao expects (01XXXXXXXXX). */
export function formatPathaoPhone(phone?: string | null) {
  let digits = (phone || "").replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) digits = digits.slice(2);
  else if (digits.startsWith("88") && digits.length === 13) digits = digits.slice(2);
  return digits;
}

export class PathaoService {
  private constructor(
    private readonly partnerId: mongoose.Types.ObjectId,
    private readonly account: IDeliveryPartnerAccount,
  ) {}

  get accountId() {
    return this.account._id.toString();
  }

  get accountName() {
    return this.account.account_name;
  }

  get sandbox() {
    return Boolean(this.account.sandbox);
  }

  /** Pickup store for this account: the test store in sandbox mode. */
  get storeId() {
    const raw = this.sandbox
      ? trimmed(this.account.test_store_id) || trimmed(this.account.store_id)
      : trimmed(this.account.store_id);
    const storeId = Number(raw);
    if (!Number.isSafeInteger(storeId) || storeId <= 0) {
      throw new Error(
        `Pathao account "${this.account.account_name}" has no valid ${this.sandbox ? "test " : ""}store ID`,
      );
    }
    return storeId;
  }

  get environment(): "live" | "sandbox" {
    return this.sandbox ? "sandbox" : "live";
  }

  private get baseUrl() {
    return this.sandbox ? PATHAO_BASE_URLS.sandbox : PATHAO_BASE_URLS.live;
  }

  /**
   * Loads a Pathao account: the given one, otherwise the first active one.
   */
  static async getInstance(accountId?: string): Promise<PathaoService> {
    await connectToDatabase();
    const partner = await DeliveryPartnerModel.findOne({
      partner_code: "PATHAO",
      is_active: true,
    });
    if (!partner) {
      throw new Error("Pathao delivery partner not found or inactive");
    }

    const account = accountId
      ? partner.accounts.find((acc) => acc._id.toString() === accountId)
      : partner.accounts.find((acc) => acc.is_active);
    if (!account) {
      throw new Error(
        accountId
          ? `Pathao account with ID ${accountId} not found`
          : "No active Pathao account. Please add one in Delivery Settings.",
      );
    }
    if (!account.is_active) {
      throw new Error(`Pathao account "${account.account_name}" is not active`);
    }
    const missing = (["client_id", "client_secret", "username", "password"] as const).filter(
      (key) => !trimmed(account[key]),
    );
    if (missing.length) {
      throw new Error(
        `Pathao account "${account.account_name}" is missing: ${missing.join(", ")}`,
      );
    }
    return new PathaoService(partner._id, account);
  }

  private async saveToken(token: TokenResponse) {
    const expiresAt = new Date(Date.now() + Number(token.expires_in || 0) * 1000);
    this.account.oauth_access_token = token.access_token;
    this.account.oauth_refresh_token = token.refresh_token;
    this.account.oauth_token_expires_at = expiresAt;
    await DeliveryPartnerModel.updateOne(
      { _id: this.partnerId, "accounts._id": this.account._id },
      {
        $set: {
          "accounts.$.oauth_access_token": token.access_token,
          "accounts.$.oauth_refresh_token": token.refresh_token,
          "accounts.$.oauth_token_expires_at": expiresAt,
        },
      },
    );
  }

  private async issueToken(body: Record<string, string>) {
    const response = await axios.post<TokenResponse>(
      `${this.baseUrl}/aladdin/api/v1/issue-token`,
      {
        client_id: trimmed(this.account.client_id),
        client_secret: trimmed(this.account.client_secret),
        ...body,
      },
      { headers: { "Content-Type": "application/json" }, timeout: REQUEST_TIMEOUT_MS },
    );
    if (!response.data?.access_token) {
      throw new PathaoApiError("Pathao did not return an access token", 502, false);
    }
    await this.saveToken(response.data);
    return response.data.access_token;
  }

  /**
   * Returns a valid access token: the cached one, else one from the refresh
   * token, else a new one from the account's username and password.
   */
  private async getAccessToken(forceNew = false): Promise<string> {
    const expiresAt = this.account.oauth_token_expires_at
      ? new Date(this.account.oauth_token_expires_at).getTime()
      : 0;
    if (
      !forceNew &&
      this.account.oauth_access_token &&
      expiresAt - TOKEN_REFRESH_MARGIN_MS > Date.now()
    ) {
      return this.account.oauth_access_token;
    }

    if (!forceNew && this.account.oauth_refresh_token) {
      try {
        return await this.issueToken({
          grant_type: "refresh_token",
          refresh_token: this.account.oauth_refresh_token,
        });
      } catch {
        // Expired or revoked refresh token: fall through to a password grant.
      }
    }

    try {
      return await this.issueToken({
        grant_type: "password",
        username: trimmed(this.account.username),
        password: trimmed(this.account.password),
      });
    } catch (error) {
      throw toPathaoError(error, "Pathao login failed. Check the account's client ID, secret, username and password.");
    }
  }

  private async authorizedPost<T>(path: string, body: unknown): Promise<T> {
    const send = async (token: string) =>
      axios.post<T>(`${this.baseUrl}${path}`, body, {
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
          Authorization: `Bearer ${token}`,
        },
        timeout: REQUEST_TIMEOUT_MS,
      });

    try {
      return (await send(await this.getAccessToken())).data;
    } catch (error) {
      // A rejected token never creates a parcel, so retrying once is safe.
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        try {
          return (await send(await this.getAccessToken(true))).data;
        } catch (retryError) {
          throw toPathaoError(retryError);
        }
      }
      throw toPathaoError(error);
    }
  }

  private async authorizedGet<T>(path: string): Promise<T> {
    const send = async (token: string) =>
      axios.get<T>(`${this.baseUrl}${path}`, {
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
          Authorization: `Bearer ${token}`,
        },
        timeout: REQUEST_TIMEOUT_MS,
      });
    try {
      return (await send(await this.getAccessToken())).data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        try {
          return (await send(await this.getAccessToken(true))).data;
        } catch (retryError) {
          throw toPathaoError(retryError);
        }
      }
      throw toPathaoError(error);
    }
  }

  async getCities(): Promise<PathaoCity[]> {
    const response = await this.authorizedGet<{ data?: { data?: PathaoCity[] } }>(
      "/aladdin/api/v1/city-list",
    );
    return response?.data?.data || [];
  }

  async getZones(cityId: number): Promise<PathaoZone[]> {
    const response = await this.authorizedGet<{ data?: { data?: PathaoZone[] } }>(
      `/aladdin/api/v1/cities/${cityId}/zone-list`,
    );
    return response?.data?.data || [];
  }

  async getAreas(zoneId: number): Promise<PathaoArea[]> {
    const response = await this.authorizedGet<{ data?: { data?: PathaoArea[] } }>(
      `/aladdin/api/v1/zones/${zoneId}/area-list`,
    );
    return response?.data?.data || [];
  }

  /**
   * Creates one parcel. Not retried automatically: a timed-out request may
   * still have created the parcel on Pathao's side.
   */
  async createOrder(order: PathaoOrderRequest): Promise<PathaoCreatedOrder> {
    const response = await this.authorizedPost<{
      code?: number;
      message?: string;
      data?: PathaoCreatedOrder;
    }>("/aladdin/api/v1/orders", order);
    if (!response?.data?.consignment_id) {
      throw new PathaoApiError(
        response?.message || "Pathao did not return a consignment ID",
        502,
        true,
      );
    }
    return response.data;
  }

  /**
   * Fetches the current state of one parcel, used by the courier status sync
   * for orders whose webhook events never arrived.
   */
  async getOrder(consignmentId: string): Promise<PathaoOrderInfo> {
    const response = await this.authorizedGet<{
      code?: number;
      message?: string;
      type?: string;
      data?: PathaoOrderInfo;
    }>(`/aladdin/api/v1/orders/${encodeURIComponent(consignmentId)}`);
    if (!response?.data?.consignment_id && !response?.data?.order_status) {
      throw new PathaoApiError(
        response?.message || "Pathao did not return order information",
        502,
        false,
      );
    }
    return response.data;
  }

  /** Field checks matching Pathao's documented limits. */
  static validateOrder(order: PathaoOrderRequest): string[] {
    const errors: string[] = [];
    const nameLength = order.recipient_name.trim().length;
    if (nameLength < 3 || nameLength > 100) {
      errors.push("Recipient name must be 3 to 100 characters");
    }
    if (!/^01\d{9}$/.test(order.recipient_phone)) {
      errors.push("Recipient phone must be an 11 digit number starting with 01");
    }
    if (order.recipient_secondary_phone && !/^01\d{9}$/.test(order.recipient_secondary_phone)) {
      errors.push("Secondary phone must be an 11 digit number starting with 01");
    }
    const addressLength = order.recipient_address.trim().length;
    if (addressLength < 10 || addressLength > 220) {
      errors.push("Recipient address must be 10 to 220 characters");
    }
    if (!Number.isInteger(order.amount_to_collect) || order.amount_to_collect < 0) {
      errors.push("Amount to collect must be a whole number of 0 or more");
    }
    if (!Number.isInteger(order.item_quantity) || order.item_quantity < 1) {
      errors.push("Item quantity must be at least 1");
    }
    if (!(order.item_weight >= 0.5 && order.item_weight <= 10)) {
      errors.push("Item weight must be between 0.5 and 10 kg");
    }
    if (![PATHAO_DELIVERY_TYPES.normal, PATHAO_DELIVERY_TYPES.onDemand].includes(order.delivery_type as 48 | 12)) {
      errors.push("Delivery type must be 48 (normal) or 12 (on demand)");
    }
    return errors;
  }
}

function toPathaoError(error: unknown, fallbackMessage?: string): PathaoApiError {
  if (error instanceof PathaoApiError) return error;
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{
      message?: string;
      errors?: Record<string, string[] | string>;
    }>;
    const status = axiosError.response?.status;
    const data = axiosError.response?.data;
    if (!status) {
      return new PathaoApiError(
        "Pathao did not respond in time. Check the Pathao panel before sending again.",
        504,
        true,
      );
    }
    return new PathaoApiError(
      data?.message || fallbackMessage || `Pathao request failed with status ${status}`,
      status,
      status >= 500,
      data?.errors,
    );
  }
  return new PathaoApiError(
    error instanceof Error ? error.message : fallbackMessage || "Unknown Pathao error",
    500,
    false,
  );
}
