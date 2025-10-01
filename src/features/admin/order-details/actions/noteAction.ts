import { NOTE_TYPES } from "../../orders/schema/noteSchema";

// Types for API responses
interface IApiResponse<T = any> {
  success: boolean;
  data?: T;
  message: string;
  timestamp?: string;
}

interface IAddNoteResponse {
  success: boolean;
  data?: {
    id: string;
    orderId: string;
    noteType: string;
    content: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    addedBy: {
      id: string;
      name: string;
      email?: string;
    };
  };
  message?: string;
  error?: string;
}

// Utility function for making API calls with proper error handling and timeout
async function makeApiCall<T = any>(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 30000 // 30 second timeout
): Promise<IApiResponse<T>> {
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
        const errorData: IApiResponse = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch (parseError) {
        errorMessage = response.statusText || errorMessage;
      }

      throw new Error(errorMessage);
    }

    const result: IApiResponse<T> = await response.json();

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

/**
 * Client-side action for adding notes to orders with real API call
 * @param orderId - The order ID to add note to
 * @param noteType - Type of note (order_note, staff_note, etc.)
 * @param content - Note content
 */
export async function addOrderNoteWithRevalidation(
  orderId: string,
  noteType: (typeof NOTE_TYPES)[number],
  content: string
): Promise<IAddNoteResponse> {
  try {
    // Validate inputs
    if (!orderId || !noteType || !content) {
      throw new Error("Order ID, note type, and content are required");
    }

    if (content.trim().length === 0) {
      throw new Error("Note content cannot be empty");
    }

    if (content.length > 5000) {
      throw new Error("Note content cannot exceed 5000 characters");
    }

    if (!NOTE_TYPES.includes(noteType)) {
      throw new Error(
        `Invalid note type. Allowed types: ${NOTE_TYPES.join(", ")}`
      );
    }

    console.log(`🔄 Adding ${noteType} to order ${orderId}...`);

    // Make API call using utility function
    const result = await makeApiCall("/api/admin/order-management/post-note", {
      method: "POST",
      body: JSON.stringify({
        orderId,
        noteType,
        content: content.trim(),
      }),
    });

    console.log(`✅ ${noteType} added to order ${orderId}`);

    return {
      success: true,
      data: result.data,
      message: result.message || `Note added successfully`,
    };
  } catch (error) {
    console.error("❌ Error adding note:", error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to add note due to unknown error",
    };
  }
}

/**
 * Convenience functions for specific note types
 */

export async function addOrderNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "order_note", content);
}

export async function addStaffNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "staff_note", content);
}

export async function addPackingNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "packaging_note", content);
}

export async function addCustomerNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "customer_note", content);
}

export async function addPaymentNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "payment_note", content);
}

export async function addReturnNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "return_note", content);
}

export async function addCourierNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "courier_note", content);
}

export async function addStatusNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "status_note", content);
}

export async function addFollowUpNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "follow_up_note", content);
}

export async function addComplaintNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "complaint_note", content);
}

export async function addDeliveryNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "delivery_note", content);
}

export async function addSpecialNote(
  orderId: string,
  content: string
): Promise<IAddNoteResponse> {
  return addOrderNoteWithRevalidation(orderId, "special_note", content);
}

// Export NOTE_TYPES for use in components
export { NOTE_TYPES } from "../../orders/schema/noteSchema";
