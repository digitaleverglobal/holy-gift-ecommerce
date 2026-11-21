import api from "@/lib/api";
import { addCourierNote } from "./noteAction";
// {
//   "invoice": "HG-1758957374044",
//   "recipient_name": "Anik",
//   "recipient_phone": "01567896550",
//   "alternative_phone": "01812345678",
//   "recipient_email": "johndoe@example.com",
//   "recipient_address": "House #10, Road #5, Dhanmondi, Dhaka",
//   "cod_amount": 0,
//   "note": "Leave at reception",
//   "item_description": "T-shirt (2x), Jeans (1x)",
//   "total_lot": 1,
//   "delivery_type": 0
// }

type ISteadFastBody = {
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  alternative_phone: string;
  recipient_email?: string;
  recipient_address: string;
  cod_amount: number;
  note?: string;
  item_description: string;
  total_lot: number;
  delivery_type: number;
  account_id?: string; // Optional account_id to select specific Steadfast account
  courier_note_text?: string; // The courier note text to be saved as courier_note type
};

export const sendToSteadFast = async (
  orderId: string,
  data: ISteadFastBody
) => {
  try {
    console.log("🔍 [sendToSteadFast] Sending data:", JSON.stringify(data, null, 2));

    // Save courier note before sending to Steadfast (if provided)
    const { courier_note_text, ...steadfastData } = data;
    if (courier_note_text && courier_note_text.trim()) {
      console.log("📝 [sendToSteadFast] Saving courier note:", courier_note_text);
      try {
        await addCourierNote(orderId, courier_note_text.trim());
        console.log("✅ [sendToSteadFast] Courier note saved successfully");
      } catch (noteError) {
        console.error("❌ [sendToSteadFast] Failed to save courier note:", noteError);
        // Continue with Steadfast submission even if note save fails
      }
    }

    // Axios automatically serializes the data, so pass data directly (not wrapped in body property)
    const response = await api.post(`/orders/${orderId}/steadfast`, steadfastData);
    console.log("response", response);
    return response;
  } catch (error: any) {
    console.error("Error sending order to Steadfast:", error);
    // Surface the server's reason (e.g. the COD-integrity check) to the
    // caller instead of failing silently.
    throw new Error(
      error?.response?.data?.message ||
        error?.message ||
        "Error sending order to Steadfast. Please try again.",
    );
  }
};

/**
 * Get all active Steadfast accounts
 * Returns the API response data directly (axios unwraps response.data)
 */
export const getSteadfastAccounts = async () => {
  try {
    const response = await api.get("/delivery-partners/active/STEADFAST");
    // Axios wraps the response, so response.data contains our API response structure
    return response.data;
  } catch (error: any) {
    console.error("Error getting Steadfast accounts:", error);
    return { success: false, data: { accounts: [] } };
  }
};
