import api from "@/lib/api";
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
};

export const sendToSteadFast = async (
  orderId: string,
  data: ISteadFastBody
) => {
  try {
    const response = await api.post(`/orders/${orderId}/steadfast`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    console.log("response", response);
    // if (response.success) {
    //   console.log("Order sent to Steadfast successfully:", response.data);
    //   return response.data;
    // }
    return response;
  } catch (error: any) {
    console.error("Error sending order to Steadfast:", error);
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
