import { ICancelReason } from "@/features/admin/generalSettings/cancelReason/types/cancelReasonTypes";
import { ICustomerTag } from "@/features/admin/generalSettings/customerTag/types/customerTagTypes";
import { IOrderSource } from "@/features/admin/generalSettings/orderSource/types/orderSourceTypes";
import { IOrderTag } from "@/features/admin/generalSettings/orderTag/types/orderTagTypes";
import { cookies } from "next/headers";

// CustomerTag API Functions
export const getCustomerTags = async (): Promise<{
  success: boolean;
  data: ICustomerTag[];
}> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/customer-tag`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch customer tags");
  }

  return response.json();
};

// OrderSource API Functions
export const getOrderSources = async (): Promise<{
  success: boolean;
  data: IOrderSource[];
}> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/order-source`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch order sources");
  }

  return response.json();
};

// OrderTag API Functions
export const getOrderTags = async (): Promise<{
  success: boolean;
  data: IOrderTag[];
}> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/order-tag`, {
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    method: "GET",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch order tags");
  }

  return response.json();
};

// CancelReason API Functions
export const getCancelReasons = async (): Promise<{
  success: boolean;
  data: ICancelReason[];
}> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/cancel-reason`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch cancel reasons");
  }

  return response.json();
};
