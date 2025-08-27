// lib/api/client/paymentHistory.api.ts
import api from "@/lib/api";
import {
  CreatePaymentHistoryData,
  PaymentHistory,
  UpdatePaymentHistoryData,
} from "../../types/paymentHistoryTypes";

// Payment History APIs (Client-side mutations)
export const createPaymentHistory = async (
  data: CreatePaymentHistoryData
): Promise<{ success: boolean; data: PaymentHistory }> => {
  const response = await api.post("/payment-history", data);
  return response.data;
};

export const updatePaymentHistory = async (
  id: string,
  data: UpdatePaymentHistoryData
): Promise<{ success: boolean; data: PaymentHistory }> => {
  const response = await api.put(`/payment-history/${id}`, data);
  return response.data;
};

export const deletePaymentHistory = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/payment-history/${id}`);
  return response.data;
};
