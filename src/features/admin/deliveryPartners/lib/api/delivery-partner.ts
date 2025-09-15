import { cookies } from "next/headers";
import {
  CreateDeliveryPartnerData,
  DeliveryPartner,
} from "../../types/deliveryPartners.types";

// GET all delivery partners
export const getDeliveryPartners = async (): Promise<{
  success: boolean;
  data: {
    delivery_partners: DeliveryPartner[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      name: string | null;
      is_active: boolean | null;
    };
  };
}> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/delivery-partners`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch delivery partners: ${response.statusText}`
    );
  }

  return response.json();
};

// PUT update delivery partner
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

//   if (!response.ok) {
//     throw new Error(
//       `Failed to update delivery partner: ${response.statusText}`
//     );
//   }

//   return response.json();
// };
