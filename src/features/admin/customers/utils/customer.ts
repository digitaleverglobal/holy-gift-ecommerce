import { format } from "date-fns";
import { FilterOptions } from "../types/customer";

export function buildFilterQuery(filters: FilterOptions): string {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== "all" && value !== "" && value !== "max") {
      params.set(key, value);
    }
  });

  // Handle date ranges
  if (filters.customerCreateDateRange?.from) {
    params.set(
      "customerCreateFrom",
      format(filters.customerCreateDateRange.from, "yyyy-MM-dd")
    );
    if (filters.customerCreateDateRange.to) {
      params.set(
        "customerCreateTo",
        format(filters.customerCreateDateRange.to, "yyyy-MM-dd")
      );
    }
  }

  if (filters.lastOrderDateRange?.from) {
    params.set(
      "lastOrderFrom",
      format(filters.lastOrderDateRange.from, "yyyy-MM-dd")
    );
    if (filters.lastOrderDateRange.to) {
      params.set(
        "lastOrderTo",
        format(filters.lastOrderDateRange.to, "yyyy-MM-dd")
      );
    }
  }

  if (filters.orderCountDateRange?.from) {
    params.set(
      "orderCountFrom",
      format(filters.orderCountDateRange.from, "yyyy-MM-dd")
    );
    if (filters.orderCountDateRange.to) {
      params.set(
        "orderCountTo",
        format(filters.orderCountDateRange.to, "yyyy-MM-dd")
      );
    }
  }

  return params.toString();
}

export function parseFilterQuery(searchParams: URLSearchParams): FilterOptions {
  const filters: FilterOptions = {
    customerCreateTime: searchParams.get("customerCreateTime") || "max",
    lastOrderRange: searchParams.get("lastOrderRange") || "max",
    orderCountRange: searchParams.get("orderCountRange") || "max",
    minimumOrders: searchParams.get("minimumOrders") || "",
    orderStatus: searchParams.get("orderStatus") || "all",
    productList: searchParams.get("productList") || "all",
    courierSuccessRate: searchParams.get("courierSuccessRate") || "all",
    customerType: searchParams.get("customerType") || "all",
    tag: searchParams.get("tag") || "all",
    district: searchParams.get("district") || "all",
    orderAmountMin: searchParams.get("orderAmountMin") || "",
    orderRelation: searchParams.get("orderRelation") || "",
  };

  // Parse date ranges
  const customerCreateFrom = searchParams.get("customerCreateFrom");
  const customerCreateTo = searchParams.get("customerCreateTo");
  if (customerCreateFrom) {
    filters.customerCreateDateRange = {
      from: new Date(customerCreateFrom),
      to: customerCreateTo ? new Date(customerCreateTo) : undefined,
    };
  }

  const lastOrderFrom = searchParams.get("lastOrderFrom");
  const lastOrderTo = searchParams.get("lastOrderTo");
  if (lastOrderFrom) {
    filters.lastOrderDateRange = {
      from: new Date(lastOrderFrom),
      to: lastOrderTo ? new Date(lastOrderTo) : undefined,
    };
  }

  const orderCountFrom = searchParams.get("orderCountFrom");
  const orderCountTo = searchParams.get("orderCountTo");
  if (orderCountFrom) {
    filters.orderCountDateRange = {
      from: new Date(orderCountFrom),
      to: orderCountTo ? new Date(orderCountTo) : undefined,
    };
  }

  return filters;
}

export function formatSuccessRate(rate: number): string {
  return `${rate.toFixed(1)}%`;
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
