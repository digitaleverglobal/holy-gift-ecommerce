import { ICancelReason } from "@/features/admin/generalSettings/cancelReason/types/cancelReasonTypes";
import { ICustomerTag } from "@/features/admin/generalSettings/customerTag/types/customerTagTypes";
import { IOrderSource } from "@/features/admin/generalSettings/orderSource/types/orderSourceTypes";
import { IOrderTag } from "@/features/admin/generalSettings/orderTag/types/orderTagTypes";
import api from "@/lib/api";

export const createCustomerTag = async (data: {
  name: string;
}): Promise<{ success: boolean; data: ICustomerTag }> => {
  const response = await api.post("/customer-tag", data);
  return response.data;
};
export const updateCustomerTagStatus = async (
  customerTagId: string,
  data: { is_active: boolean }
): Promise<{ success: boolean; data: ICustomerTag }> => {
  const response = await api.patch(`/customer-tag/${customerTagId}`, data);
  return response.data;
};

export const createOrderSource = async (data: {
  name: string;
}): Promise<{ success: boolean; data: IOrderSource }> => {
  const response = await api.post("/order-source", data);
  return response.data;
};

export const updateOrderSourceStatus = async (
  orderSourceId: string,
  data: { is_active: boolean }
): Promise<{ success: boolean; data: IOrderSource }> => {
  const response = await api.patch(`/order-source/${orderSourceId}`, data);
  return response.data;
};
export const createOrderTag = async (data: {
  name: string;
}): Promise<{ success: boolean; data: IOrderTag }> => {
  const response = await api.post("/order-tag", data);
  return response.data;
};

export const updateOrderTagStatus = async (
  orderTagId: string,
  data: { is_active: boolean }
): Promise<{ success: boolean; data: IOrderTag }> => {
  const response = await api.patch(`/order-tag/${orderTagId}`, data);
  return response.data;
};
export const createCancelReason = async (data: {
  name: string;
}): Promise<{ success: boolean; data: ICancelReason }> => {
  const response = await api.post("/cancel-reason", data);
  return response.data;
};

export const updateCancelReasonStatus = async (
  cancelReasonId: string,
  data: { is_active: boolean }
): Promise<{ success: boolean; data: ICancelReason }> => {
  const response = await api.patch(`/cancel-reason/${cancelReasonId}`, data);
  return response.data;
};
