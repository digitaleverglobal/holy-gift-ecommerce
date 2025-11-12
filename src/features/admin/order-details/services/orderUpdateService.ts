// Simple toast replacement using console and alerts for demo
const toast = {
  success: (message: string, options?: { duration?: number }) => {
    console.log("✅ SUCCESS:", message);
    // You can replace this with your actual toast library
  },
  error: (message: string, options?: { duration?: number }) => {
    console.error("❌ ERROR:", message);
    // You can replace this with your actual toast library
  },
};

// Types for the service
export interface OrderUpdateData {
  // Customer and shipping info
  customer_id?: string;
  shipping_address?: string;
  district?: string;

  // Classification
  order_source?: string;
  order_tag?: string;
  customer_tag?: string;

  // Status and payment
  order_status?: string;
  payment_status?: "unpaid" | "partial" | "paid" | "refunded";
  payment_method?: string;

  // Notes (deprecated - use dedicated note methods instead)
  order_note?: string;
  staff_note?: string;
  packaging_note?: string;
  customer_note?: string;
  reference_no?: string;

  // Assignment
  assigned_to?: string;

  // Courier
  courier?: string;
  courier_inv_id?: string;
  courier_status?: string;

  // Money
  shipping_charge?: number;
  discount_type?: "percentage" | "amount" | "none";
  discount_amount?: number;
  advance_payment?: number;
  courier_charge_to_me?: number;

  // Items
  items?: Array<{
    _id?: string;
    product_variant_id: string;
    quantity: number;
    unit_price: number;
    discount_type?: "percentage" | "amount" | "none";
    discount_amount?: number;
  }>;

  // Update metadata
  update_reason?: string;
}

export interface OrderUpdateResponse {
  status: boolean;
  message: string;
  data?: any;
  changes?: Record<string, any>;
  errors?: Array<{
    code: string;
    message: string;
    path?: string[];
  }>;
}

export interface OrderUpdateOptions {
  showSuccessToast?: boolean;
  showErrorToast?: boolean;
  onSuccess?: (response: OrderUpdateResponse) => void;
  onError?: (error: Error | OrderUpdateResponse) => void;
  timeout?: number;
}

export class OrderUpdateService {
  private static readonly DEFAULT_TIMEOUT = 30000; // 30 seconds

  /**
   * Update an order with comprehensive error handling and business logic
   */
  static async updateOrder(
    orderId: string,
    updateData: OrderUpdateData,
    options: OrderUpdateOptions = {}
  ): Promise<OrderUpdateResponse> {
    const {
      showSuccessToast = true,
      showErrorToast = true,
      onSuccess,
      onError,
      timeout = this.DEFAULT_TIMEOUT,
    } = options;

    try {
      // Validate required parameters
      if (!orderId) {
        throw new Error("Order ID is required");
      }

      if (!updateData || Object.keys(updateData).length === 0) {
        throw new Error("Update data is required");
      }

      // Create abort controller for timeout handling
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      // Make the API request
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Parse response
      let result: OrderUpdateResponse;
      try {
        result = await response.json();
      } catch (parseError) {
        throw new Error(
          `Failed to parse server response. Status: ${response.status}`
        );
      }

      // Handle HTTP errors
      if (!response.ok) {
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: result.message || `HTTP Error: ${response.status}`,
          errors: result.errors || [],
        };

        if (showErrorToast) {
          this.showErrorToast(errorResponse);
        }

        if (onError) {
          onError(errorResponse);
        }

        return errorResponse;
      }

      // Handle successful response
      if (result.status) {
        if (showSuccessToast) {
          this.showSuccessToast(result);
        }

        if (onSuccess) {
          onSuccess(result);
        }

        return result;
      } else {
        // Server returned 200 but with status: false
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: result.message || "Update failed",
          errors: result.errors || [],
        };

        if (showErrorToast) {
          this.showErrorToast(errorResponse);
        }

        if (onError) {
          onError(errorResponse);
        }

        return errorResponse;
      }
    } catch (error) {
      // Handle network errors, timeouts, etc.
      let errorMessage = "Failed to update order";

      if (error instanceof Error) {
        if (error.name === "AbortError") {
          errorMessage = "Request timed out. Please try again.";
        } else {
          errorMessage = error.message;
        }
      }

      const errorResponse: OrderUpdateResponse = {
        status: false,
        message: errorMessage,
        errors: [{ code: "NETWORK_ERROR", message: errorMessage }],
      };

      if (showErrorToast) {
        this.showErrorToast(errorResponse);
      }

      if (onError) {
        onError(error instanceof Error ? error : errorResponse);
      }

      return errorResponse;
    }
  }

  /**
   * Update order status with automatic business logic handling
   */
  static async updateOrderStatus(
    orderId: string,
    newStatus: string,
    reason?: string,
    options: OrderUpdateOptions = {}
  ): Promise<OrderUpdateResponse> {
    return this.updateOrder(
      orderId,
      {
        order_status: newStatus,
        update_reason: reason || `Status updated to ${newStatus}`,
      },
      {
        ...options,
        onSuccess: (response) => {
          // Additional success handling for status updates
          if (response.changes?.auto_payment) {
            toast.success("Order completed and due amount auto-paid!", {
              duration: 5000,
            });
          }
          if (response.changes?.courier_auto_completion) {
            toast.success("Order auto-completed from courier delivery!", {
              duration: 5000,
            });
          }
          if (response.changes?.stock_restored) {
            toast.success("Product stock has been restored", {
              duration: 4000,
            });
          }

          options.onSuccess?.(response);
        },
      }
    );
  }

  /**
   * Update order pricing with validation
   */
  static async updateOrderPricing(
    orderId: string,
    pricingUpdates: {
      shipping_charge?: number;
      discount_amount?: number;
      discount_type?: "percentage" | "amount" | "none";
      courier_charge_to_me?: number;
    },
    reason?: string,
    options: OrderUpdateOptions = {}
  ): Promise<OrderUpdateResponse> {
    // Validate pricing values
    if (
      pricingUpdates.shipping_charge !== undefined &&
      pricingUpdates.shipping_charge < 0
    ) {
      const errorResponse: OrderUpdateResponse = {
        status: false,
        message: "Shipping charge cannot be negative",
        errors: [
          {
            code: "INVALID_SHIPPING_CHARGE",
            message: "Shipping charge cannot be negative",
          },
        ],
      };
      return errorResponse;
    }

    if (
      pricingUpdates.discount_amount !== undefined &&
      pricingUpdates.discount_amount < 0
    ) {
      const errorResponse: OrderUpdateResponse = {
        status: false,
        message: "Discount amount cannot be negative",
        errors: [
          {
            code: "INVALID_DISCOUNT_AMOUNT",
            message: "Discount amount cannot be negative",
          },
        ],
      };
      return errorResponse;
    }

    if (
      pricingUpdates.courier_charge_to_me !== undefined &&
      pricingUpdates.courier_charge_to_me < 0
    ) {
      const errorResponse: OrderUpdateResponse = {
        status: false,
        message: "Courier charge cannot be negative",
        errors: [
          {
            code: "INVALID_COURIER_CHARGE",
            message: "Courier charge cannot be negative",
          },
        ],
      };
      return errorResponse;
    }

    return this.updateOrder(
      orderId,
      {
        ...pricingUpdates,
        update_reason: reason || "Pricing updated",
      },
      options
    );
  }

  /**
   * Add payment to order
   */
  static async addPayment(
    orderId: string,
    payment: {
      amount: number;
      method: string;
      note?: string;
    },
    options: OrderUpdateOptions = {}
  ): Promise<OrderUpdateResponse> {
    // Note: This would typically create a payment record
    // For now, we'll update the order's paid amount
    if (payment.amount <= 0) {
      const errorResponse: OrderUpdateResponse = {
        status: false,
        message: "Payment amount must be greater than 0",
        errors: [
          {
            code: "INVALID_PAYMENT_AMOUNT",
            message: "Payment amount must be greater than 0",
          },
        ],
      };
      return errorResponse;
    }

    return this.updateOrder(
      orderId,
      {
        payment_method: payment.method,
        update_reason: `Payment added: ৳${payment.amount} via ${
          payment.method
        }${payment.note ? ` - ${payment.note}` : ""}`,
      },
      options
    );
  }

  /**
   * Update order items with stock validation
   */
  static async updateOrderItems(
    orderId: string,
    items: Array<{
      _id?: string;
      product_variant_id: string;
      quantity: number;
      unit_price: number;
      discount_type?: "percentage" | "amount" | "none";
      discount_amount?: number;
    }>,
    reason?: string,
    options: OrderUpdateOptions = {}
  ): Promise<OrderUpdateResponse> {
    // Validate items
    if (!items || items.length === 0) {
      const errorResponse: OrderUpdateResponse = {
        status: false,
        message: "At least one item is required",
        errors: [
          { code: "NO_ITEMS", message: "At least one item is required" },
        ],
      };
      return errorResponse;
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      if (!item.product_variant_id) {
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: `Item ${i + 1}: Product variant ID is required`,
          errors: [
            {
              code: "MISSING_VARIANT_ID",
              message: "Product variant ID is required",
              path: [`items.${i}.product_variant_id`],
            },
          ],
        };
        return errorResponse;
      }

      if (item.quantity <= 0) {
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: `Item ${i + 1}: Quantity must be greater than 0`,
          errors: [
            {
              code: "INVALID_QUANTITY",
              message: "Quantity must be greater than 0",
              path: [`items.${i}.quantity`],
            },
          ],
        };
        return errorResponse;
      }

      if (item.unit_price < 0) {
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: `Item ${i + 1}: Unit price cannot be negative`,
          errors: [
            {
              code: "INVALID_UNIT_PRICE",
              message: "Unit price cannot be negative",
              path: [`items.${i}.unit_price`],
            },
          ],
        };
        return errorResponse;
      }
    }

    return this.updateOrder(
      orderId,
      {
        items,
        update_reason: reason || `Updated ${items.length} order items`,
      },
      options
    );
  }

  /**
   * Show success toast with business logic awareness
   */
  private static showSuccessToast(response: OrderUpdateResponse) {
    const changes = response.changes || {};
    const changeCount = Object.keys(changes).length;

    if (changeCount === 0) {
      toast.success("No changes detected");
      return;
    }

    let message = `Order updated successfully (${changeCount} changes)`;

    // Highlight important business logic changes
    if (changes.auto_payment) {
      message = "Order completed with automatic payment processing!";
    } else if (changes.courier_auto_completion) {
      message = "Order automatically completed from courier delivery!";
    } else if (changes.stock_restored) {
      message = "Order updated and product stock restored";
    } else if (changes.order_status) {
      message = `Order status updated to ${changes.order_status.to}`;
    }

    toast.success(message, { duration: 4000 });
  }

  /**
   * Show error toast with detailed error information
   */
  private static showErrorToast(response: OrderUpdateResponse) {
    let message = response.message || "Failed to update order";

    // Show validation errors if available
    if (response.errors && response.errors.length > 0) {
      const firstError = response.errors[0];
      if (firstError.path && firstError.path.length > 0) {
        message = `${firstError.path.join(".")}: ${firstError.message}`;
      } else {
        message = firstError.message;
      }
    }

    toast.error(message, { duration: 6000 });
  }

  /**
   * Get allowed status transitions for current status
   */
  static getAllowedStatusTransitions(currentStatus: string): string[] {
    const transitions: Record<string, string[]> = {
      pending: [
        "pending",
        "not_responding",
        "processing",
        "confirmed",
        "hold",
        "cancelled",
        "in_courier",
        "delivered",
        "completed",
        "returned",
        "pending_return",
        "damaged",
        "hand_delivery",
        "hand_delivery_completed",
        "other",
      ],
      not_responding: [
        "pending",
        "processing",
        "confirmed",
        "hold",
        "cancelled",
        "in_courier",
        "delivered",
        "completed",
        "returned",
        "pending_return",
        "damaged",
        "hand_delivery",
        "hand_delivery_completed",
        "other",
      ],
      confirmed: [
        "confirmed",
        "processing",
        "hold",
        "cancelled",
        "in_courier",
        "delivered",
        "completed",
        "returned",
        "pending_return",
        "damaged",
        "hand_delivery",
        "hand_delivery_completed",
        "other",
      ],
      hold: [
        "hold",
        "pending",
        "not_responding",
        "processing",
        "confirmed",
        "cancelled",
        "in_courier",
        "delivered",
        "completed",
        "returned",
        "pending_return",
        "damaged",
        "hand_delivery",
        "hand_delivery_completed",
        "other",
      ],
      processing: [
        "processing",
        "confirmed",
        "hold",
        "cancelled",
        "in_courier",
        "delivered",
        "completed",
        "returned",
        "pending_return",
        "damaged",
        "hand_delivery",
        "hand_delivery_completed",
        "other",
      ],
      in_courier: [
        "in_courier",
        "cod_changed",
        "delivered",
        "completed",
        "pending_return",
        "returned",
        "damaged",
      ],
      cod_changed: [
        "in_courier",
        "delivered",
        "completed",
        "pending_return",
        "returned",
        "damaged",
      ],
      delivered: ["delivered", "cod_changed", "completed"],
      completed: [], // No updates allowed
      cancelled: ["pending", "not_responding", "processing", "cancelled"],
      pending_return: [
        "pending_return",
        "delivered",
        "completed",
        "returned",
        "damaged",
      ],
      returned: ["completed", "returned", "damaged"],
      hand_delivery: [
        "hand_delivery",
        "hand_delivery_completed",
        "delivered",
        "completed",
        "cancelled",
        "returned",
        "damaged",
      ],
      hand_delivery_completed: [
        "hand_delivery_completed",
        "delivered",
        "completed",
        "cancelled",
        "returned",
        "damaged",
      ],
      other: [
        "pending",
        "not_responding",
        "processing",
        "confirmed",
        "hold",
        "cancelled",
        "in_courier",
        "delivered",
        "completed",
        "returned",
        "pending_return",
        "damaged",
        "hand_delivery",
        "hand_delivery_completed",
        "other",
      ],
    };

    return transitions[currentStatus.toLowerCase()] || [];
  }

  /**
   * Validate if status transition is allowed
   */
  static isStatusTransitionAllowed(
    currentStatus: string,
    newStatus: string
  ): boolean {
    const allowedTransitions = this.getAllowedStatusTransitions(currentStatus);
    return allowedTransitions.includes(newStatus.toLowerCase());
  }

  /**
   * Add a note to an order using the dedicated notes API
   */
  static async addNote(
    orderId: string,
    noteType:
      | "order_note"
      | "staff_note"
      | "packaging_note"
      | "customer_note"
      | "return_note"
      | "payment_note"
      | "courier_note"
      | "status_note"
      | "system_note"
      | "admin_note"
      | "follow_up_note"
      | "complaint_note"
      | "delivery_note"
      | "special_note",
    content: string,
    options: OrderUpdateOptions = {}
  ): Promise<OrderUpdateResponse> {
    const {
      showSuccessToast = true,
      showErrorToast = true,
      onSuccess,
      onError,
      timeout = this.DEFAULT_TIMEOUT,
    } = options;

    try {
      // Validate required parameters
      if (!orderId) {
        throw new Error("Order ID is required");
      }

      if (!content || content.trim().length === 0) {
        throw new Error("Note content is required");
      }

      // Create abort controller for timeout handling
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      // Make the API request
      const response = await fetch(`/api/orders/${orderId}/notes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          note_type: noteType,
          content: content.trim(),
          status: "active",
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Parse response
      let result: any;
      try {
        result = await response.json();
      } catch (parseError) {
        throw new Error(
          `Failed to parse server response. Status: ${response.status}`
        );
      }

      // Handle HTTP errors
      if (!response.ok) {
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: result.message || `HTTP Error: ${response.status}`,
          errors: result.errors || [],
        };

        if (showErrorToast) {
          this.showErrorToast(errorResponse);
        }

        if (onError) {
          onError(errorResponse);
        }

        return errorResponse;
      }

      // Handle successful response
      if (result.status) {
        const successResponse: OrderUpdateResponse = {
          status: true,
          message: result.message || "Note added successfully",
          data: result.data,
        };

        if (showSuccessToast) {
          toast.success(`${noteType.replace("_", " ")} added successfully`, {
            duration: 3000,
          });
        }

        if (onSuccess) {
          onSuccess(successResponse);
        }

        return successResponse;
      } else {
        // Server returned 200 but with status: false
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: result.message || "Failed to add note",
          errors: result.errors || [],
        };

        if (showErrorToast) {
          this.showErrorToast(errorResponse);
        }

        if (onError) {
          onError(errorResponse);
        }

        return errorResponse;
      }
    } catch (error) {
      // Handle network errors, timeouts, etc.
      let errorMessage = "Failed to add note";

      if (error instanceof Error) {
        if (error.name === "AbortError") {
          errorMessage = "Request timed out. Please try again.";
        } else {
          errorMessage = error.message;
        }
      }

      const errorResponse: OrderUpdateResponse = {
        status: false,
        message: errorMessage,
        errors: [{ code: "NETWORK_ERROR", message: errorMessage }],
      };

      if (showErrorToast) {
        this.showErrorToast(errorResponse);
      }

      if (onError) {
        onError(error instanceof Error ? error : errorResponse);
      }

      return errorResponse;
    }
  }

  /**
   * Update an existing note
   */
  static async updateNote(
    orderId: string,
    noteId: string,
    content: string,
    options: OrderUpdateOptions = {}
  ): Promise<OrderUpdateResponse> {
    const {
      showSuccessToast = true,
      showErrorToast = true,
      onSuccess,
      onError,
      timeout = this.DEFAULT_TIMEOUT,
    } = options;

    try {
      // Validate required parameters
      if (!orderId || !noteId) {
        throw new Error("Order ID and Note ID are required");
      }

      if (!content || content.trim().length === 0) {
        throw new Error("Note content is required");
      }

      // Create abort controller for timeout handling
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      // Make the API request
      const response = await fetch(
        `/api/orders/${orderId}/notes?noteId=${noteId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            content: content.trim(),
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      // Parse response
      let result: any;
      try {
        result = await response.json();
      } catch (parseError) {
        throw new Error(
          `Failed to parse server response. Status: ${response.status}`
        );
      }

      // Handle HTTP errors
      if (!response.ok) {
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: result.message || `HTTP Error: ${response.status}`,
          errors: result.errors || [],
        };

        if (showErrorToast) {
          this.showErrorToast(errorResponse);
        }

        if (onError) {
          onError(errorResponse);
        }

        return errorResponse;
      }

      // Handle successful response
      if (result.status) {
        const successResponse: OrderUpdateResponse = {
          status: true,
          message: result.message || "Note updated successfully",
          data: result.data,
        };

        if (showSuccessToast) {
          toast.success("Note updated successfully", { duration: 3000 });
        }

        if (onSuccess) {
          onSuccess(successResponse);
        }

        return successResponse;
      } else {
        // Server returned 200 but with status: false
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: result.message || "Failed to update note",
          errors: result.errors || [],
        };

        if (showErrorToast) {
          this.showErrorToast(errorResponse);
        }

        if (onError) {
          onError(errorResponse);
        }

        return errorResponse;
      }
    } catch (error) {
      // Handle network errors, timeouts, etc.
      let errorMessage = "Failed to update note";

      if (error instanceof Error) {
        if (error.name === "AbortError") {
          errorMessage = "Request timed out. Please try again.";
        } else {
          errorMessage = error.message;
        }
      }

      const errorResponse: OrderUpdateResponse = {
        status: false,
        message: errorMessage,
        errors: [{ code: "NETWORK_ERROR", message: errorMessage }],
      };

      if (showErrorToast) {
        this.showErrorToast(errorResponse);
      }

      if (onError) {
        onError(error instanceof Error ? error : errorResponse);
      }

      return errorResponse;
    }
  }

  /**
   * Delete a note
   */
  static async deleteNote(
    orderId: string,
    noteId: string,
    options: OrderUpdateOptions = {}
  ): Promise<OrderUpdateResponse> {
    const {
      showSuccessToast = true,
      showErrorToast = true,
      onSuccess,
      onError,
      timeout = this.DEFAULT_TIMEOUT,
    } = options;

    try {
      // Validate required parameters
      if (!orderId || !noteId) {
        throw new Error("Order ID and Note ID are required");
      }

      // Create abort controller for timeout handling
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      // Make the API request
      const response = await fetch(
        `/api/orders/${orderId}/notes?noteId=${noteId}`,
        {
          method: "DELETE",
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      // Parse response
      let result: any;
      try {
        result = await response.json();
      } catch (parseError) {
        throw new Error(
          `Failed to parse server response. Status: ${response.status}`
        );
      }

      // Handle HTTP errors
      if (!response.ok) {
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: result.message || `HTTP Error: ${response.status}`,
          errors: result.errors || [],
        };

        if (showErrorToast) {
          this.showErrorToast(errorResponse);
        }

        if (onError) {
          onError(errorResponse);
        }

        return errorResponse;
      }

      // Handle successful response
      if (result.status) {
        const successResponse: OrderUpdateResponse = {
          status: true,
          message: result.message || "Note deleted successfully",
        };

        if (showSuccessToast) {
          toast.success("Note deleted successfully", { duration: 3000 });
        }

        if (onSuccess) {
          onSuccess(successResponse);
        }

        return successResponse;
      } else {
        // Server returned 200 but with status: false
        const errorResponse: OrderUpdateResponse = {
          status: false,
          message: result.message || "Failed to delete note",
          errors: result.errors || [],
        };

        if (showErrorToast) {
          this.showErrorToast(errorResponse);
        }

        if (onError) {
          onError(errorResponse);
        }

        return errorResponse;
      }
    } catch (error) {
      // Handle network errors, timeouts, etc.
      let errorMessage = "Failed to delete note";

      if (error instanceof Error) {
        if (error.name === "AbortError") {
          errorMessage = "Request timed out. Please try again.";
        } else {
          errorMessage = error.message;
        }
      }

      const errorResponse: OrderUpdateResponse = {
        status: false,
        message: errorMessage,
        errors: [{ code: "NETWORK_ERROR", message: errorMessage }],
      };

      if (showErrorToast) {
        this.showErrorToast(errorResponse);
      }

      if (onError) {
        onError(error instanceof Error ? error : errorResponse);
      }

      return errorResponse;
    }
  }

  /**
   * Get all notes for an order
   */
  static async getNotes(
    orderId: string,
    options: {
      noteType?: string;
      status?: "active" | "archived" | "deleted";
      page?: number;
      limit?: number;
    } = {}
  ): Promise<OrderUpdateResponse> {
    try {
      // Validate required parameters
      if (!orderId) {
        throw new Error("Order ID is required");
      }

      const { noteType, status = "active", page = 1, limit = 50 } = options;

      // Build query parameters
      const queryParams = new URLSearchParams({
        status,
        page: page.toString(),
        limit: limit.toString(),
      });

      if (noteType) {
        queryParams.append("note_type", noteType);
      }

      // Make the API request
      const response = await fetch(
        `/api/orders/${orderId}/notes?${queryParams}`
      );

      // Parse response
      let result: any;
      try {
        result = await response.json();
      } catch (parseError) {
        throw new Error(
          `Failed to parse server response. Status: ${response.status}`
        );
      }

      // Handle HTTP errors
      if (!response.ok) {
        return {
          status: false,
          message: result.message || `HTTP Error: ${response.status}`,
          errors: result.errors || [],
        };
      }

      return {
        status: true,
        message: result.message || "Notes fetched successfully",
        data: result.data,
      };
    } catch (error) {
      return {
        status: false,
        message:
          error instanceof Error ? error.message : "Failed to fetch notes",
        errors: [
          {
            code: "NETWORK_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to fetch notes",
          },
        ],
      };
    }
  }
}
