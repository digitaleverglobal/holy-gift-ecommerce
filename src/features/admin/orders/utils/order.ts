import { format } from "date-fns";
import { OrderFilters } from "../types/order";

export function buildOrderFilterQuery(filters: OrderFilters): string {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== "all" && value !== "" && value !== "max") {
      params.set(key, value);
    }
  });

  // Handle date ranges
  if (filters.orderCreatedDateRange?.from) {
    params.set(
      "orderCreatedFrom",
      format(filters.orderCreatedDateRange.from, "yyyy-MM-dd")
    );
    if (filters.orderCreatedDateRange.to) {
      params.set(
        "orderCreatedTo",
        format(filters.orderCreatedDateRange.to, "yyyy-MM-dd")
      );
    }
  }

  if (filters.courierSubmittedDateRange?.from) {
    params.set(
      "courierSubmittedFrom",
      format(filters.courierSubmittedDateRange.from, "yyyy-MM-dd")
    );
    if (filters.courierSubmittedDateRange.to) {
      params.set(
        "courierSubmittedTo",
        format(filters.courierSubmittedDateRange.to, "yyyy-MM-dd")
      );
    }
  }

  if (filters.statusAddedDateRange?.from) {
    params.set(
      "statusAddedFrom",
      format(filters.statusAddedDateRange.from, "yyyy-MM-dd")
    );
    if (filters.statusAddedDateRange.to) {
      params.set(
        "statusAddedTo",
        format(filters.statusAddedDateRange.to, "yyyy-MM-dd")
      );
    }
  }

  if (filters.noteAddedDateRange?.from) {
    params.set(
      "noteAddedFrom",
      format(filters.noteAddedDateRange.from, "yyyy-MM-dd")
    );
    if (filters.noteAddedDateRange.to) {
      params.set(
        "noteAddedTo",
        format(filters.noteAddedDateRange.to, "yyyy-MM-dd")
      );
    }
  }

  return params.toString();
}

export function parseOrderFilterQuery(
  searchParams: URLSearchParams
): OrderFilters {
  const filters: OrderFilters = {
    orderCreatedAt: searchParams.get("orderCreatedAt") || "max",
    courierSubmittedAt: searchParams.get("courierSubmittedAt") || "max",
    statusAddedAt: searchParams.get("statusAddedAt") || "max",
    noteAddedAt: searchParams.get("noteAddedAt") || "max",
    employee: searchParams.get("employee") || "all",
    status: searchParams.get("status") || "all",
    employeeAction: searchParams.get("employeeAction") || "all",
    orderSource: searchParams.get("orderSource") || "",
    orderTag: searchParams.get("orderTag") || "all",
    courier: searchParams.get("courier") || "all",
    courierStatus: searchParams.get("courierStatus") || "all",
    courierSuccessRate: searchParams.get("courierSuccessRate") || "all",
    courierCharged: searchParams.get("courierCharged") || "all",
    productList: searchParams.get("productList") || "all",
    district: searchParams.get("district") || "all",
    paymentStatus: searchParams.get("paymentStatus") || "all",
    website: searchParams.get("website") || "all",
    printStatus: searchParams.get("printStatus") || "all",
    search: searchParams.get("search") || "",
  };

  // Parse date ranges
  const orderCreatedFrom = searchParams.get("orderCreatedFrom");
  const orderCreatedTo = searchParams.get("orderCreatedTo");
  if (orderCreatedFrom) {
    filters.orderCreatedDateRange = {
      from: new Date(orderCreatedFrom),
      to: orderCreatedTo ? new Date(orderCreatedTo) : undefined,
    };
  }

  const courierSubmittedFrom = searchParams.get("courierSubmittedFrom");
  const courierSubmittedTo = searchParams.get("courierSubmittedTo");
  if (courierSubmittedFrom) {
    filters.courierSubmittedDateRange = {
      from: new Date(courierSubmittedFrom),
      to: courierSubmittedTo ? new Date(courierSubmittedTo) : undefined,
    };
  }

  const statusAddedFrom = searchParams.get("statusAddedFrom");
  const statusAddedTo = searchParams.get("statusAddedTo");
  if (statusAddedFrom) {
    filters.statusAddedDateRange = {
      from: new Date(statusAddedFrom),
      to: statusAddedTo ? new Date(statusAddedTo) : undefined,
    };
  }

  const noteAddedFrom = searchParams.get("noteAddedFrom");
  const noteAddedTo = searchParams.get("noteAddedTo");
  if (noteAddedFrom) {
    filters.noteAddedDateRange = {
      from: new Date(noteAddedFrom),
      to: noteAddedTo ? new Date(noteAddedTo) : undefined,
    };
  }

  return filters;
}

export function formatOrderDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
