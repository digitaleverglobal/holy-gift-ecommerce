import { cookies } from "next/headers";
import { DeliveryChargeResponse } from "../../types/deliveryPartners.types";

export const getDeliveryCharges = async (): Promise<DeliveryChargeResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/delivery-charge`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch delivery charges: ${response.statusText}`);
  }

  return response.json();
};
