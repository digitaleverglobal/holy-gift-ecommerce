import api from "@/lib/api";
import {
  CreateDeliveryPartnerData,
  DeliveryPartner,
  UpdateDeliveryChargeData,
} from "../../types/deliveryPartners.types";

export const updateDeliveryPartner = async (
  id: string,
  data: Partial<CreateDeliveryPartnerData>
): Promise<{ success: boolean; data: DeliveryPartner }> => {
  const response = await api.put(`/delivery-partners/${id}`, data);
  return response.data;
};

export const updateDeliveryCharge = async (
  // id: string,
  data: UpdateDeliveryChargeData
): Promise<{ success: boolean; data: DeliveryPartner }> => {
  const response = await api.put(`/delivery-charge`, data);
  return response.data;
};
