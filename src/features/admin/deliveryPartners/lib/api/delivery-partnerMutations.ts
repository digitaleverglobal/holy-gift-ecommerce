// export const updateDeliveryPartner = async (
//   id: string,
//   data: Partial<CreateDeliveryPartnerData>
// ): Promise<{ success: boolean; data: DeliveryPartner }> => {
//   const response = await fetch(
//     `${process.env.NEXT_PUBLIC_API_URL}/delivery-partners/${id}`,
//     {
//       method: "PUT",
//       headers: {
//         "Content-Type": "application/json",
//       },
//       body: JSON.stringify(data),
//     }
//   );

import api from "@/lib/api";
import {
  CreateDeliveryPartnerData,
  DeliveryPartner,
} from "../../types/deliveryPartners.types";

//   if (!response.ok) {
//     throw new Error(
//       `Failed to update delivery partner: ${response.statusText}`
//     );
//   }

//   return response.json();
// };
export const updateDeliveryPartner = async (
  id: string,
  data: Partial<CreateDeliveryPartnerData>
): Promise<{ success: boolean; data: DeliveryPartner }> => {
  const response = await api.put(`/delivery-partners/${id}`, data);
  return response.data;
};

// export const updatePurchase = async (
//   id: string,
//   data: UpdatePurchaseData
// ): Promise<{ success: boolean; data: Purchase }> => {
//   const response = await api.put(`/purchase/${id}`, data);
//   return response.data;
// };
