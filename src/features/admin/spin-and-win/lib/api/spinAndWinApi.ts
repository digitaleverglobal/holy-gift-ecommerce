import type {
  ICustomerReward,
  ISpinCampaign,
  ISpinReward,
} from "../../types/spinAndWin.types";
import type { RewardInput } from "../../validation/spinAndWin.validation";

// ═══════════════════════════════════════════════════════════════
// SPIN & WIN ADMIN API CLIENT
// ═══════════════════════════════════════════════════════════════

const API_BASE = "/api/admin/spin-and-win";

/** Unwraps the { success, data } envelope and surfaces server messages. */
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const result = await response.json().catch(() => null);

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.error?.message ||
        result?.message ||
        "Request failed. Please try again.",
    );
  }

  return (result?.data ?? result) as T;
}

function jsonBody(body: unknown): RequestInit {
  return {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export type CampaignListItem = ISpinCampaign & {
  id: string;
  reward_count: number;
};

export type RewardSegment = ISpinReward & {
  id: string;
  remaining_quantity: number | null;
  product_id?: any;
};

export async function getCampaigns(): Promise<CampaignListItem[]> {
  const data = await request<{ campaigns: CampaignListItem[] }>(
    `${API_BASE}/campaigns`,
  );
  return data.campaigns || [];
}

export async function getCampaign(id: string): Promise<{
  campaign: ISpinCampaign & { id: string };
  rewards: RewardSegment[];
}> {
  return request(`${API_BASE}/campaigns/${id}`);
}

export async function createCampaign(payload: Record<string, unknown>) {
  return request<{ campaign: ISpinCampaign }>(`${API_BASE}/campaigns`, {
    method: "POST",
    ...jsonBody(payload),
  });
}

export async function updateCampaign(
  id: string,
  payload: Record<string, unknown>,
) {
  return request<{ campaign: ISpinCampaign }>(`${API_BASE}/campaigns/${id}`, {
    method: "PUT",
    ...jsonBody(payload),
  });
}

export async function deleteCampaign(id: string) {
  return request<{ deleted: boolean }>(`${API_BASE}/campaigns/${id}`, {
    method: "DELETE",
  });
}

export async function createReward(campaignId: string, payload: RewardInput) {
  return request<{ reward: ISpinReward }>(
    `${API_BASE}/campaigns/${campaignId}/rewards`,
    { method: "POST", ...jsonBody(payload) },
  );
}

export async function updateReward(rewardId: string, payload: RewardInput) {
  return request<{ reward: ISpinReward }>(`${API_BASE}/rewards/${rewardId}`, {
    method: "PUT",
    ...jsonBody(payload),
  });
}

export async function deleteReward(rewardId: string) {
  return request<{ deleted: boolean }>(`${API_BASE}/rewards/${rewardId}`, {
    method: "DELETE",
  });
}

/** Uploads segment artwork and returns its public URL. */
export async function uploadSegmentImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  // No Content-Type header here — the browser has to set the multipart
  // boundary itself, and passing one of our own would break the parse.
  const data = await request<{ url: string }>(`${API_BASE}/upload`, {
    method: "POST",
    body: formData,
  });
  return data.url;
}

export interface IssuedRewardFilters {
  campaign_id?: string;
  reward_type?: string;
  status?: string;
  search?: string;
  order_invoice_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  limit?: number;
}

export type IssuedReward = ICustomerReward & { id: string };

export async function getIssuedRewards(filters: IssuedRewardFilters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  return request<{
    rewards: IssuedReward[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
    summary: Record<string, number>;
  }>(`${API_BASE}/issued-rewards?${params.toString()}`);
}

export interface SpinStats {
  total_spins: number;
  total_winners: number;
  rewards_issued: number;
  rewards_used: number;
  rewards_expired: number;
  rewards_cancelled: number;
  rewards_available: number;
  spin_orders: number;
  total_discount_given: number;
  total_spin_revenue: number;
  free_products_claimed: number;
  win_rate: number;
  reward_usage_rate: number;
  conversion_rate: number;
}

export async function getSpinStats(campaignId?: string): Promise<SpinStats> {
  const query = campaignId ? `?campaign_id=${campaignId}` : "";
  const data = await request<{ stats: SpinStats }>(`${API_BASE}/stats${query}`);
  return data.stats;
}
