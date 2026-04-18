import {
  CashInHand,
  CashInHandResponse,
  CashInHandSummaryResponse,
  CreateCashInHandData,
  UpdateCashInHandData,
} from "../../types/cash-in-hand.types";

// Cash In Hand APIs
export const getCashInHand = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  start_date?: string;
  end_date?: string;
  min_amount?: number;
  max_amount?: number;
}): Promise<CashInHandResponse> => {
  const query = new URLSearchParams();
  if (params) {
    if (params.page) query.append("page", params.page.toString());
    if (params.limit) query.append("limit", params.limit.toString());
    if (params.sort) query.append("sort", params.sort);
    if (params.order) query.append("order", params.order);
    if (params.search) query.append("search", params.search);
    if (params.start_date) query.append("start_date", params.start_date);
    if (params.end_date) query.append("end_date", params.end_date);
    if (params.min_amount !== undefined)
      query.append("min_amount", params.min_amount.toString());
    if (params.max_amount !== undefined)
      query.append("max_amount", params.max_amount.toString());
  }

  const res = await fetch(
    `/api/admin/cashbook/cash-in-hand?${query.toString()}`,
    {
      credentials: "include",
    }
  );
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message || json?.message || "Failed to fetch cash in hand"
    );
  return json;
};

export const getCashInHandSummary =
  async (): Promise<CashInHandSummaryResponse> => {
    const res = await fetch(`/api/admin/cashbook/cash-in-hand?summary=true`, {
      credentials: "include",
    });
    const json = await res.json();
    if (!res.ok)
      throw new Error(
        json?.error?.message ||
          json?.message ||
          "Failed to fetch cash in hand summary"
      );
    return json;
  };

export const getCashInHandById = async (
  id: string
): Promise<{ success: boolean; data: CashInHand }> => {
  const res = await fetch(`/api/admin/cashbook/cash-in-hand/${id}`, {
    credentials: "include",
  });
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message ||
        json?.message ||
        "Failed to fetch cash in hand item"
    );
  return json;
};

export const createCashInHand = async (
  data: CreateCashInHandData
): Promise<{ success: boolean; data: CashInHand }> => {
  const res = await fetch(`/api/admin/cashbook/cash-in-hand`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message ||
        json?.message ||
        "Failed to create cash in hand entry"
    );
  return json;
};

export const updateCashInHand = async (
  id: string,
  data: UpdateCashInHandData
): Promise<{ success: boolean; data: CashInHand }> => {
  const res = await fetch(`/api/admin/cashbook/cash-in-hand/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message ||
        json?.message ||
        "Failed to update cash in hand entry"
    );
  return json;
};

export const deleteCashInHand = async (
  id: string
): Promise<{ success: boolean }> => {
  const res = await fetch(`/api/admin/cashbook/cash-in-hand/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message ||
        json?.message ||
        "Failed to delete cash in hand entry"
    );
  return json;
};
