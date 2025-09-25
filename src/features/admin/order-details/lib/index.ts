import { DropdownData } from "./types";
import { fetchOrderSources } from "./fetchOrderSources";
import { fetchCustomerTags } from "./fetchCustomerTags";
import { fetchOrderTags } from "./fetchOrderTags";

/**
 * Fetches all dropdown data in parallel
 * @returns Promise<DropdownData> - Object containing all dropdown data
 */
export async function fetchAllDropdownData(): Promise<DropdownData> {
  try {
    const [orderSources, customerTags, orderTags] = await Promise.all([
      fetchOrderSources(),
      fetchCustomerTags(),
      fetchOrderTags(),
    ]);

    return {
      orderSources,
      customerTags,
      orderTags,
    };
  } catch (error) {
    console.error("Error fetching dropdown data:", error);
    return {
      orderSources: [],
      customerTags: [],
      orderTags: [],
    };
  }
}

// Re-export individual functions for flexibility
export { fetchOrderSources } from "./fetchOrderSources";
export { fetchCustomerTags } from "./fetchCustomerTags";
export { fetchOrderTags } from "./fetchOrderTags";
export * from "./types";
