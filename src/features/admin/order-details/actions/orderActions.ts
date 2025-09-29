import axios from "axios";
import { OrderUpdateData } from "../services/orderUpdateService";

// Server action for updating order data with revalidation
export async function updateOrderWithRevalidation(
  orderId: string,
  updateData: OrderUpdateData,
  reason?: string
) {
  try {
    // Make the API call from server
    const response = await fetch(`/api/orders/${orderId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        orderId,
        ...updateData,
        update_reason: reason,
      }),
    });
    const result = await response.json();
    if (!result.ok) {
      throw new Error(result.message || "Failed to update order");
    }

    // Revalidate the page data
    // revalidatePath(`/admin/orders/management/${orderId}`);

    return {
      success: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    console.error("Error updating order:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update order",
    };
  }
}

// Server action for status updates with revalidation
export async function updateOrderStatusWithRevalidation(
  orderId: string,
  newStatus: string,
  note?: string
) {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const response = await fetch(`${baseUrl}/api/orders/update-status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        orderId,
        status: newStatus,
        note: note || `Status updated to ${newStatus}`,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to update order status");
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    console.error("Error updating order status:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update order status",
    };
  }
}

// Server action for adding payments with revalidation
export async function addPaymentWithRevalidation(
  orderId: string,
  payment: {
    amount: number;
    method: string;
    note?: string;
  }
) {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const response = await fetch(`${baseUrl}/api/orders/add-payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        orderId,
        ...payment,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to add payment");
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    console.error("Error adding payment:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to add payment",
    };
  }
}

// Server action for adding notes with revalidation
export async function addNoteWithRevalidation(
  orderId: string,
  noteType: string,
  note: string
) {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const response = await fetch(`${baseUrl}/api/orders/add-note`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        orderId,
        noteType,
        note,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to add note");
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    console.error("Error adding note:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to add note",
    };
  }
}
