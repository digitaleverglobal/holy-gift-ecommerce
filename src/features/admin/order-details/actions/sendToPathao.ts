import api from "@/lib/api";
import { addCourierNote } from "./noteAction";

export interface PathaoSendBody {
  account_id?: string;
  note?: string; // sent to Pathao as special_instruction
  alternative_phone?: string;
  item_weight?: number; // kg, 0.5 to 10
  delivery_type?: 48 | 12; // 48 normal, 12 on demand
  courier_note_text?: string; // saved as a courier note on the order
}

export interface PathaoSendResult {
  success: boolean;
  message: string;
  data?: {
    consignment_id?: string;
    status?: string;
    delivery_fee?: number;
    account_id?: string;
  };
}

/**
 * Sends one confirmed order to Pathao. Never throws: failures come back as
 * `success: false` with the server's message, so callers can show it.
 */
export const sendToPathao = async (
  orderId: string,
  body: PathaoSendBody,
): Promise<PathaoSendResult> => {
  const { courier_note_text, ...pathaoBody } = body;
  if (courier_note_text?.trim()) {
    try {
      await addCourierNote(orderId, courier_note_text.trim());
    } catch (noteError) {
      // The parcel matters more than the note; send anyway.
      console.error("Failed to save courier note before Pathao send:", noteError);
    }
  }

  try {
    const response = await api.post(`/orders/${orderId}/pathao`, pathaoBody);
    // The route replies via sendResponse(): { status, message, data }.
    const body = response.data as {
      status?: boolean;
      message?: string;
      data?: PathaoSendResult["data"];
    };
    return {
      success: body?.status === true,
      message: body?.message || "",
      data: body?.data,
    };
  } catch (error: any) {
    return {
      success: false,
      message:
        error?.response?.data?.message ||
        error?.message ||
        "Error sending order to Pathao. Please try again.",
    };
  }
};

/** Active Pathao accounts (names only, no credentials) for the account picker. */
export const getPathaoAccounts = async (): Promise<{
  success: boolean;
  data: {
    accounts: Array<{
      id: string;
      account_name: string;
      account_label?: string;
      sandbox?: boolean;
    }>;
  };
}> => {
  try {
    const response = await api.get("/delivery-partners/active/PATHAO");
    return response.data;
  } catch (error) {
    console.error("Error getting Pathao accounts:", error);
    return { success: false, data: { accounts: [] } };
  }
};
