// lib/api/client/invoiceSettings.api.ts
import api from "@/lib/api";
import {
  IInvoiceSettings,
  UpdateInvoiceSettingsData,
} from "../../types/invoice.types";

export const updateInvoiceSettings = async (
  data: UpdateInvoiceSettingsData
): Promise<{ success: boolean; data: IInvoiceSettings }> => {
  const response = await api.put("/invoice-settings", data);
  return response.data;
};
