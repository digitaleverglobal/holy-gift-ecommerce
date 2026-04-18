import api from "@/lib/api";
import { IPaymentGateway, IUpdateGatewayData } from "../types/gatewayTypes";

// Update payment gateway function following the user's pattern
export const updatePaymentGateway = async (
  id: string,
  data: IUpdateGatewayData
): Promise<{ success: boolean; data: IPaymentGateway }> => {
  const response = await api.put(`/gateway/${id}`, data);
  return {
    success: response.data.success,
    data: response.data.data,
  };
};
