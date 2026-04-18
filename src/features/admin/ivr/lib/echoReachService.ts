import { EchoReachSettingsModel } from "../schema/echoReachSettings.schema";
import type { IEchoReachSettings } from "../schema/echoReachSettings.schema";

const ECHO_REACH_BASE_URL = "https://echoreach.sslwireless.com/api/v1";
// Token validity: EchoReach tokens don't expire quickly, but we refresh after 23h
const TOKEN_VALIDITY_MS = 23 * 60 * 60 * 1000;

export async function getEchoReachConfig(): Promise<IEchoReachSettings> {
  return EchoReachSettingsModel.getCurrentSettings();
}

/**
 * Get a valid Bearer token for EchoReach API.
 * Caches the token in the DB and only re-authenticates when expired.
 */
export async function getEchoReachToken(): Promise<string> {
  const settings = await EchoReachSettingsModel.getCurrentSettings();

  const now = new Date();
  const isTokenValid =
    settings.token &&
    settings.token_expires_at &&
    settings.token_expires_at > now;

  if (isTokenValid) {
    return settings.token!;
  }

  // Re-authenticate
  const response = await fetch(`${ECHO_REACH_BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: settings.email,
      password: settings.password,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`EchoReach login failed (${response.status}): ${text}`);
  }

  const data = await response.json();

  if (data.code !== 200 || !data.data?.token) {
    throw new Error(`EchoReach login error: ${data.message || "Unknown error"}`);
  }

  const token: string = data.data.token;
  const expiresAt = new Date(now.getTime() + TOKEN_VALIDITY_MS);

  // Persist token in settings
  await EchoReachSettingsModel.findByIdAndUpdate(settings._id, {
    token,
    token_expires_at: expiresAt,
  });

  return token;
}

export interface EchoReachIvrCallResult {
  client_trans_id: number;
  company_id: number;
  msisdn: string;
  date: string;
  file_url: string;
}

/**
 * Create an IVR call via EchoReach
 */
export async function createEchoReachIvrCall(params: {
  msisdn: string;
  voice_id: number;
  date: string;
  vid: string;
  wait_sec: number;
}): Promise<EchoReachIvrCallResult> {
  const token = await getEchoReachToken();

  const response = await fetch(`${ECHO_REACH_BASE_URL}/createIvrCall`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      vid: params.vid,
      voice_id: params.voice_id,
      msisdn: params.msisdn,
      date: params.date,
      is_feedback: 1,
      wait_sec: params.wait_sec,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`EchoReach createIvrCall failed (${response.status}): ${text}`);
  }

  const data = await response.json();

  if (data.code !== 200) {
    throw new Error(`EchoReach createIvrCall error: ${data.message || "Unknown error"}`);
  }

  return data.data as EchoReachIvrCallResult;
}

export interface EchoReachVoiceItem {
  id: number;
  title: string;
  voice_file: string;
  created_at: string;
}

/**
 * Fetch voice studio list from EchoReach
 */
export async function getEchoReachVoiceList(): Promise<EchoReachVoiceItem[]> {
  const token = await getEchoReachToken();

  const response = await fetch(`${ECHO_REACH_BASE_URL}/getVoiceStudioList`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`EchoReach getVoiceStudioList failed (${response.status}): ${text}`);
  }

  const data = await response.json();

  if (data.code !== 200) {
    throw new Error(`EchoReach voice list error: ${data.message || "Unknown error"}`);
  }

  return (data.data?.data ?? []) as EchoReachVoiceItem[];
}

export interface EchoReachUploadResult {
  id: number;
  title: string;
  voice_file: string;
}

/**
 * Upload a voice file to EchoReach Voice Studio
 */
export async function uploadVoiceToEchoReach(
  fileBuffer: Buffer,
  fileName: string,
  title: string,
  mimeType: string
): Promise<EchoReachUploadResult> {
  const token = await getEchoReachToken();

  const formData = new FormData();
  formData.append("title", title);
  const blob = new Blob([fileBuffer], { type: mimeType });
  formData.append("voice_file", blob, fileName);

  const response = await fetch(`${ECHO_REACH_BASE_URL}/createVoiceStudio`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`EchoReach uploadVoice failed (${response.status}): ${text}`);
  }

  const data = await response.json();

  if (data.code !== 200) {
    throw new Error(`EchoReach upload error: ${data.message || "Unknown error"}`);
  }

  return {
    id: data.data.id,
    title: data.data.title,
    voice_file: data.data.voice_file,
  };
}

/**
 * Normalize Bangladeshi phone number to 11-digit format starting with 0
 */
export function normalizePhone(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("880") && cleaned.length === 13) {
    cleaned = "0" + cleaned.substring(3);
  } else if (cleaned.startsWith("88") && cleaned.length === 12) {
    cleaned = "0" + cleaned.substring(2);
  } else if (!cleaned.startsWith("0") && cleaned.length === 10) {
    cleaned = "0" + cleaned;
  }
  return cleaned;
}
