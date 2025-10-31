import api from "@/lib/api";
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
  const response = await api.get("/cashbook/cash-in-hand", { params });
  return response.data;
};

export const getCashInHandSummary =
  async (): Promise<CashInHandSummaryResponse> => {
    const response = await api.get("/cashbook/cash-in-hand?summary=true");
    return response.data;
  };

export const getCashInHandById = async (
  id: string
): Promise<{ success: boolean; data: CashInHand }> => {
  const response = await api.get(`/cashbook/cash-in-hand/${id}`);
  return response.data;
};

export const createCashInHand = async (
  data: CreateCashInHandData
): Promise<{ success: boolean; data: CashInHand }> => {
  const response = await api.post("/cashbook/cash-in-hand", data);
  return response.data;
};

export const updateCashInHand = async (
  id: string,
  data: UpdateCashInHandData
): Promise<{ success: boolean; data: CashInHand }> => {
  const response = await api.put(`/cashbook/cash-in-hand/${id}`, data);
  return response.data;
};

export const deleteCashInHand = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/cashbook/cash-in-hand/${id}`);
  return response.data;
};
