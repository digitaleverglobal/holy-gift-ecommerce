// lib/api/client/purchase.api.ts
import api from "@/lib/api";
import {
  CreatePurchaseData,
  Purchase,
  UpdatePurchaseData,
} from "../../types/purchase.types";

// Purchase APIs (Client-side mutations)
export const createPurchase = async (
  data: CreatePurchaseData
): Promise<{ success: boolean; data: Purchase }> => {
  const response = await api.post("/purchase", data);
  return response.data;
};

export const updatePurchase = async (
  id: string,
  data: UpdatePurchaseData
): Promise<{ success: boolean; data: Purchase }> => {
  const response = await api.put(`/purchase/${id}`, data);
  return response.data;
};

export const deletePurchase = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/purchase/${id}`);
  return response.data;
};
