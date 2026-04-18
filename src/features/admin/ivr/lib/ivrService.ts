// IVR Service Library
// Handles communication with the IVR API

import type {
  IVRConfig,
  IVRCallResponse,
  IVRCallLogsResponse,
} from "../types/ivr.types";
import { IVRSettingsModel } from "../schema/ivrSettings.schema";

const IVR_BASE_URL = process.env.IVR_BASE_URL || "http://103.17.150.129:1881";

/**
 * Get IVR configuration from database
 * Falls back to environment variables if database is not available
 */
export async function getIVRConfig(): Promise<IVRConfig> {
  try {
    const settings = await IVRSettingsModel.getCurrentSettings();
    return {
      enabled: settings.enabled,
      api_key: settings.api_key,
      sender_number: settings.sender_number,
      default_language: settings.default_language,
      confirm_text_bn: settings.confirm_text_bn,
      confirm_text_en: settings.confirm_text_en,
      cancel_text_bn: settings.cancel_text_bn,
      cancel_text_en: settings.cancel_text_en,
    };
  } catch (error) {
    // Fallback to environment variables if database is not available
    console.warn("Failed to fetch IVR config from database, using env fallback:", error);
    return {
      enabled: process.env.IVR_ENABLED === "true",
      api_key: process.env.IVR_API_KEY || "",
      sender_number: process.env.IVR_SENDER_NUMBER || "09617615913",
      default_language: (process.env.IVR_DEFAULT_LANGUAGE as "bn" | "en") || "bn",
      confirm_text_bn:
        process.env.IVR_CONFIRM_TEXT_BN ||
        "আসসালামু আলাইকুম, {customer_name} সাহেব, হলি গিফট থেকে আপনার অর্ডার {invoice_id} এর পরিমাণ {order_amount} টাকা, অর্ডার নিশ্চিত করতে ১ চাপুন, আর অর্ডার বাতিল করতে ০ চাপুন। ধন্যবাদ।",
      confirm_text_en:
        process.env.IVR_CONFIRM_TEXT_EN ||
        "Dear {customer_name}, your order {invoice_id} with amount {order_amount} has been received at Holy Gift. Please press 1 to confirm your order and press 0 to cancel your order. Thank you.",
    };
  }
}

/**
 * Prepare text template with variables
 */
export function prepareTextTemplate(
  template: string,
  variables: {
    customer_name?: string;
    invoice_id?: string;
    order_amount?: string | number;
  },
): string {
  let text = template;
  if (variables.customer_name) {
    text = text.replace(/\{customer_name\}/g, variables.customer_name);
  }
  if (variables.invoice_id) {
    text = text.replace(/\{invoice_id\}/g, variables.invoice_id);
  }
  if (variables.order_amount !== undefined) {
    text = text.replace(/\{order_amount\}/g, String(variables.order_amount));
  }
  return text;
}

/**
 * Send IVR call to a phone number
 */
export async function sendIVRCall(params: {
  phone: string;
  text: string;
  language: "bn" | "en";
}): Promise<IVRCallResponse> {
  const config = await getIVRConfig();

  if (!config.api_key) {
    throw new Error("IVR API key is not configured");
  }

  // Clean phone number - ensure it starts with 0 and has 11 digits
  let cleanedPhone = params.phone.replace(/\D/g, "");
  if (cleanedPhone.startsWith("88")) {
    cleanedPhone = cleanedPhone.substring(2);
  }
  if (!cleanedPhone.startsWith("0")) {
    cleanedPhone = "0" + cleanedPhone;
  }

  const response = await fetch(`${IVR_BASE_URL}/api/voice/call`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.api_key,
    },
    body: JSON.stringify({
      src: config.sender_number,
      dst: cleanedPhone,
      language: params.language,
      text: params.text,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`IVR API error (${response.status}): ${errorText}`);
  }

  return response.json();
}

/**
 * Fetch call logs from IVR provider
 */
export async function fetchCallLogs(params: {
  fromDate: string; // YYYY-MM-DD format
  toDate: string; // YYYY-MM-DD format
}): Promise<IVRCallLogsResponse> {
  const config = await getIVRConfig();

  if (!config.api_key) {
    throw new Error("IVR API key is not configured");
  }

  const url = `${IVR_BASE_URL}/api/call-logs?from_date=${params.fromDate}&to_date=${params.toDate}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.api_key,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`IVR API error (${response.status}): ${errorText}`);
  }

  return response.json();
}

/**
 * Normalize phone number for matching
 */
export function normalizePhoneNumber(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");

  // Remove +88 or 88 prefix
  if (cleaned.startsWith("880")) {
    cleaned = cleaned.substring(3);
  } else if (cleaned.startsWith("88") && cleaned.length === 12) {
    cleaned = cleaned.substring(2);
  }

  // Ensure it starts with 0
  if (!cleaned.startsWith("0") && cleaned.length === 10) {
    cleaned = "0" + cleaned;
  }

  return cleaned;
}
