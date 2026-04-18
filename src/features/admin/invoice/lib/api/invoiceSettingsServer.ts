// lib/api/client/invoiceSettings.api.ts
import { cookies } from "next/headers";
import { IInvoiceSettings } from "../../types/invoice.types";

export const getOrCreateInvoiceSettings = async (): Promise<{
  success: boolean;
  data: IInvoiceSettings;
}> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/invoice-settings`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch invoice settings");
  }

  return response.json();
};
