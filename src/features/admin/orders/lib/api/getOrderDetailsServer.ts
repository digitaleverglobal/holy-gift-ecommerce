// getOrderDetailsServer.ts
"use server";
import { cookies } from "next/headers";
import { OrderDetails } from "../../types/order_details";

export interface OrderDetailsResponse {
  status: boolean;
  message: string;
  data?: OrderDetails;
}

export const getOrderDetailsServer = async (
  orderId: string
): Promise<OrderDetailsResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/orders/${orderId}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    return {
      status: false,
      message: `Failed to fetch order details: ${response.statusText}`,
    };
  }

  return response.json();
};
