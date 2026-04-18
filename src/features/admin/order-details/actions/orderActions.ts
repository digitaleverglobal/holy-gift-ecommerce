import { OrderUpdateData } from "../services/orderUpdateService";
// import { simulateApiDelay, generateFakeApiResponse } from "../lib/fakeData";

// Types for API responses
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message: string;
  timestamp?: string;
}

interface OrderStatusUpdateResponse {
  success: boolean;
  data?: any;
  message?: string;
  error?: string;
}

// Utility function for making API calls with proper error handling and timeout
async function makeApiCall<T = any>(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 30000 // 30 second timeout
): Promise<ApiResponse<T>> {
  try {
    // Add timeout to the fetch request
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      signal: controller.signal,
      ...options,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorMessage = `API call failed (${response.status})`;

      try {
        const errorData: ApiResponse = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch (parseError) {
        errorMessage = response.statusText || errorMessage;
      }

      throw new Error(errorMessage);
    }

    const result: ApiResponse<T> = await response.json();

    if (!result.success) {
      throw new Error(result.message || "API call unsuccessful");
    }

    return result;
  } catch (error) {
    // Handle different types of errors
    if (error instanceof Error) {
      if (error.name === "AbortError") {
        throw new Error("Request timed out - please try again");
      }
      if (error.message.includes("fetch")) {
        throw new Error("Network error - please check your connection");
      }
    }
    throw error;
  }
}

// Server action for updating order data with revalidation
// export async function updateOrderWithRevalidation(
//   orderId: string,
//   updateData: OrderUpdateData,
//   reason?: string
// ) {
//   try {
//     // Simulate API delay
//     await simulateApiDelay();

//     // Simulate 90% success rate
//     const isSuccess = Math.random() > 0.1;

//     if (!isSuccess) {
//       throw new Error("Failed to update order due to network error");
//     }

//     const fakeResponse = generateFakeApiResponse(
//       { orderId, ...updateData, updatedAt: new Date().toISOString() },
//       true,
//       "Order updated successfully"
//     );

//     return {
//       success: true,
//       data: fakeResponse.data,
//       message: fakeResponse.message,
//     };
//   } catch (error) {
//     console.error("Error updating order:", error);
//     return {
//       success: false,
//       error: error instanceof Error ? error.message : "Failed to update order",
//     };
//   }
// }

// Client-side action for status updates with real API call
export async function updateOrderStatusWithRevalidation(
  orderId: string,
  newStatus: string,
  holdData?: {
    followUpDate?: string;
    followUpNote?: string;
    holdReason?: string;
    cancelReasonId?: string;
    cancelNote?: string;
  }
): Promise<OrderStatusUpdateResponse> {
  try {
    // Validate inputs
    if (!orderId || !newStatus) {
      throw new Error("Order ID and status are required");
    }

    console.log(`🔄 Updating order ${orderId} status to ${newStatus}...`);

    // Prepare request body
    const requestBody: any = {
      orderId,
      status: newStatus,
    };

    // Add hold data if status is "hold" and holdData is provided
    if (newStatus === "hold" && holdData) {
      if (holdData.followUpDate)
        requestBody.followUpDate = holdData.followUpDate;
      if (holdData.followUpNote)
        requestBody.followUpNote = holdData.followUpNote;
      if (holdData.holdReason) requestBody.holdReason = holdData.holdReason;
    }

    // Add cancel data if status is "cancelled" and holdData is provided
    if (newStatus === "cancelled" && holdData) {
      if (holdData.cancelReasonId)
        requestBody.cancelReasonId = holdData.cancelReasonId;
      if (holdData.cancelNote) requestBody.cancelNote = holdData.cancelNote;
    }

    // Make API call using utility function
    const result = await makeApiCall(
      "/api/admin/order-management/update-order-status",
      {
        method: "PUT",
        body: JSON.stringify(requestBody),
      }
    );

    console.log(`✅ Order ${orderId} status updated to ${newStatus}`);

    return {
      success: true,
      data: result.data,
      message: result.message || `Status updated to ${newStatus} successfully`,
    };
  } catch (error) {
    console.error("❌ Error updating order status:", error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update order status due to unknown error",
    };
  }
}

// // Server action for adding payments with revalidation
// export async function addPaymentWithRevalidation(
//   orderId: string,
//   payment: {
//     amount: number;
//     method: string;
//     note?: string;
//   }
// ) {
//   try {
//     // Simulate API delay
//     await simulateApiDelay();

//     // Simulate 92% success rate
//     const isSuccess = Math.random() > 0.08;

//     if (!isSuccess) {
//       throw new Error("Payment processing failed - please try again");
//     }

//     const fakeResponse = generateFakeApiResponse(
//       {
//         orderId,
//         payment: {
//           id: `payment-${Date.now()}`,
//           amount: payment.amount,
//           method: payment.method,
//           note: payment.note,
//           addedAt: new Date().toISOString(),
//         },
//       },
//       true,
//       `Payment of ৳${payment.amount} added successfully`
//     );

//     return {
//       success: true,
//       data: fakeResponse.data,
//       message: fakeResponse.message,
//     };
//   } catch (error) {
//     console.error("Error adding payment:", error);
//     return {
//       success: false,
//       error: error instanceof Error ? error.message : "Failed to add payment",
//     };
//   }
// }

// // Server action for adding notes with revalidation
// export async function addNoteWithRevalidation(
//   orderId: string,
//   noteType: string,
//   note: string
// ) {
//   try {
//     // Simulate API delay
//     await simulateApiDelay();

//     // Simulate 95% success rate
//     const isSuccess = Math.random() > 0.05;

//     if (!isSuccess) {
//       throw new Error("Failed to save note - please try again");
//     }

//     const fakeResponse = generateFakeApiResponse(
//       {
//         orderId,
//         note: {
//           id: `note-${Date.now()}`,
//           type: noteType,
//           content: note,
//           addedAt: new Date().toISOString(),
//           addedBy: "Admin User",
//         },
//       },
//       true,
//       `${noteType} note added successfully`
//     );

//     return {
//       success: true,
//       data: fakeResponse.data,
//       message: fakeResponse.message,
//     };
//   } catch (error) {
//     console.error("Error adding note:", error);
//     return {
//       success: false,
//       error: error instanceof Error ? error.message : "Failed to add note",
//     };
//   }
// }
