/**
 * Utility functions to manage GTM purchase event data in localStorage
 * This ensures purchase events are only triggered once per order
 */

const STORAGE_KEY = "gtm_pending_purchase";
const TRIGGERED_ORDERS_KEY = "gtm_triggered_orders";

export interface PendingPurchaseData {
  orderId: string;
  orderData: any;
  product: any;
  variant: any;
  totalPrice: number;
  deliveryFee: number;
  coupon?: any;
  transactionId: string;
  customerId?: string;
  timestamp: number;
}

/**
 * Store purchase data in localStorage for later triggering on success page
 */
export const storePendingPurchase = (
  data: Omit<PendingPurchaseData, "timestamp">
) => {
  try {
    const purchaseData: PendingPurchaseData = {
      ...data,
      timestamp: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(purchaseData));
    console.log("Stored pending purchase data for order:", data.orderId);
  } catch (error) {
    console.error("Error storing pending purchase data:", error);
  }
};

/**
 * Retrieve and remove pending purchase data from localStorage
 */
export const getPendingPurchase = (): PendingPurchaseData | null => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return null;

    const purchaseData: PendingPurchaseData = JSON.parse(data);

    // Check if data is older than 1 hour (stale data cleanup)
    const ONE_HOUR = 60 * 60 * 1000;
    if (Date.now() - purchaseData.timestamp > ONE_HOUR) {
      localStorage.removeItem(STORAGE_KEY);
      console.log("Removed stale purchase data");
      return null;
    }

    return purchaseData;
  } catch (error) {
    console.error("Error retrieving pending purchase data:", error);
    return null;
  }
};

/**
 * Clear pending purchase data from localStorage
 */
export const clearPendingPurchase = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    console.log("Cleared pending purchase data");
  } catch (error) {
    console.error("Error clearing pending purchase data:", error);
  }
};

/**
 * Check if an order has already triggered a purchase event
 */
export const hasOrderTriggered = (orderId: string): boolean => {
  try {
    const triggeredOrders = localStorage.getItem(TRIGGERED_ORDERS_KEY);
    if (!triggeredOrders) return false;

    const orders: string[] = JSON.parse(triggeredOrders);
    return orders.includes(orderId);
  } catch (error) {
    console.error("Error checking triggered orders:", error);
    return false;
  }
};

/**
 * Mark an order as having triggered a purchase event
 */
export const markOrderAsTriggered = (orderId: string) => {
  try {
    let triggeredOrders: string[] = [];
    const existing = localStorage.getItem(TRIGGERED_ORDERS_KEY);

    if (existing) {
      triggeredOrders = JSON.parse(existing);
    }

    if (!triggeredOrders.includes(orderId)) {
      triggeredOrders.push(orderId);

      // Keep only the last 100 order IDs to prevent localStorage from growing indefinitely
      if (triggeredOrders.length > 100) {
        triggeredOrders = triggeredOrders.slice(-100);
      }

      localStorage.setItem(
        TRIGGERED_ORDERS_KEY,
        JSON.stringify(triggeredOrders)
      );
      console.log("Marked order as triggered:", orderId);
    }
  } catch (error) {
    console.error("Error marking order as triggered:", error);
  }
};
