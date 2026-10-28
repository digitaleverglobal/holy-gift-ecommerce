/**
 * Deduplication for GTM purchase events.
 *
 * The purchase event itself is built from the saved order on the
 * success page (see trackPurchaseFromOrder in gtm-events.ts). This
 * module only remembers which order ids already fired so a refresh or
 * a second visit doesn't double-count the conversion.
 */

const TRIGGERED_ORDERS_KEY = "gtm_triggered_orders";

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
