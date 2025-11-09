// import { format } from "date-fns";
// import { FilterOptions } from "../types/customer";

// export function buildFilterQuery(filters: FilterOptions): string {
//   const params = new URLSearchParams();

//   Object.entries(filters).forEach(([key, value]) => {
//     if (value && value !== "all" && value !== "" && value !== "max") {
//       params.set(key, value);
//     }
//   });

//   // Handle date ranges
//   if (filters.customerCreateDateRange?.from) {
//     params.set(
//       "customerCreateFrom",
//       format(filters.customerCreateDateRange.from, "yyyy-MM-dd")
//     );
//     if (filters.customerCreateDateRange.to) {
//       params.set(
//         "customerCreateTo",
//         format(filters.customerCreateDateRange.to, "yyyy-MM-dd")
//       );
//     }
//   }

//   if (filters.lastOrderDateRange?.from) {
//     params.set(
//       "lastOrderFrom",
//       format(filters.lastOrderDateRange.from, "yyyy-MM-dd")
//     );
//     if (filters.lastOrderDateRange.to) {
//       params.set(
//         "lastOrderTo",
//         format(filters.lastOrderDateRange.to, "yyyy-MM-dd")
//       );
//     }
//   }

//   if (filters.orderCountDateRange?.from) {
//     params.set(
//       "orderCountFrom",
//       format(filters.orderCountDateRange.from, "yyyy-MM-dd")
//     );
//     if (filters.orderCountDateRange.to) {
//       params.set(
//         "orderCountTo",
//         format(filters.orderCountDateRange.to, "yyyy-MM-dd")
//       );
//     }
//   }

//   return params.toString();
// }

// export function parseFilterQuery(searchParams: URLSearchParams): FilterOptions {
//   const filters: FilterOptions = {
//     customerCreateTime: searchParams.get("customerCreateTime") || "max",
//     lastOrderRange: searchParams.get("lastOrderRange") || "max",
//     orderCountRange: searchParams.get("orderCountRange") || "max",
//     minimumOrders: searchParams.get("minimumOrders") || "",
//     orderStatus: searchParams.get("orderStatus") || "all",
//     productList: searchParams.get("productList") || "all",
//     courierSuccessRate: searchParams.get("courierSuccessRate") || "all",
//     customerType: searchParams.get("customerType") || "all",
//     tag: searchParams.get("tag") || "all",
//     district: searchParams.get("district") || "all",
//     orderAmountMin: searchParams.get("orderAmountMin") || "",
//     orderRelation: searchParams.get("orderRelation") || "",
//   };

//   // Parse date ranges
//   const customerCreateFrom = searchParams.get("customerCreateFrom");
//   const customerCreateTo = searchParams.get("customerCreateTo");
//   if (customerCreateFrom) {
//     filters.customerCreateDateRange = {
//       from: new Date(customerCreateFrom),
//       to: customerCreateTo ? new Date(customerCreateTo) : undefined,
//     };
//   }

//   const lastOrderFrom = searchParams.get("lastOrderFrom");
//   const lastOrderTo = searchParams.get("lastOrderTo");
//   if (lastOrderFrom) {
//     filters.lastOrderDateRange = {
//       from: new Date(lastOrderFrom),
//       to: lastOrderTo ? new Date(lastOrderTo) : undefined,
//     };
//   }

//   const orderCountFrom = searchParams.get("orderCountFrom");
//   const orderCountTo = searchParams.get("orderCountTo");
//   if (orderCountFrom) {
//     filters.orderCountDateRange = {
//       from: new Date(orderCountFrom),
//       to: orderCountTo ? new Date(orderCountTo) : undefined,
//     };
//   }

//   return filters;
// }

// export function formatSuccessRate(rate: number): string {
//   return `${rate.toFixed(1)}%`;
// }

// export function formatDate(dateString: string): string {
//   return new Date(dateString).toLocaleDateString("en-BD", {
//     year: "numeric",
//     month: "short",
//     day: "numeric",
//   });
// }
// utils/customer.ts
import { format, parseISO } from "date-fns";

export const formatDate = (dateString: string): string => {
  try {
    return format(parseISO(dateString), "MMM dd, yyyy");
  } catch {
    return "Invalid date";
  }
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatSuccessRate = (rate: string): string => {
  const numericRate = parseFloat(rate.replace("%", ""));
  return `${numericRate.toFixed(1)}%`;
};

export const getSuccessRateColor = (rate: string): string => {
  const numericRate = parseFloat(rate.replace("%", ""));
  if (numericRate >= 80) return "text-green-600";
  if (numericRate >= 60) return "text-yellow-600";
  if (numericRate >= 40) return "text-orange-600";
  return "text-red-600";
};

export const getSuccessRateVariant = (
  rate: string
): "default" | "secondary" | "destructive" => {
  const numericRate = parseFloat(rate.replace("%", ""));
  if (numericRate >= 80) return "default";
  if (numericRate >= 60) return "secondary";
  return "destructive";
};

export const getCustomerTypeVariant = (
  customerType: string
): "default" | "secondary" => {
  return customerType === "repeat" ? "default" : "secondary";
};

export const truncateText = (
  text: string | null | undefined,
  maxLength: number
): string => {
  if (!text || typeof text !== "string") return "";
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + "...";
};

export const formatOrderDate = (dateString: string): string => {
  try {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return "Invalid date";
  }
};

// Customer level utility functions
export const getCustomerLevel = (
  completedOrders: number,
  cancelledOrders: number = 0
): number => {
  // Fraud detection - if customer has 0 completed and 3+ cancelled orders
  if (completedOrders === 0 && cancelledOrders >= 3) return -1; // Fraud

  // Regular level progression based on completed orders
  if (completedOrders >= 11) return 4; // Platinum
  if (completedOrders >= 6) return 3; // Gold
  if (completedOrders >= 2 && completedOrders <= 5) return 2; // Silver (2-5 completed)
  if (completedOrders === 1) return 1; // Regular (1 completed)
  return 0; // New (0 completed)
};

export const getCustomerLevelTitle = (level: number): string => {
  switch (level) {
    case -1:
      return "Fraud";
    case 4:
      return "Platinum";
    case 3:
      return "Gold";
    case 2:
      return "Silver";
    case 1:
      return "Regular";
    case 0:
      return "New";
    default:
      return "Unknown";
  }
};

export const getCustomerLevelBadgeClass = (level: number): string => {
  switch (level) {
    case -1:
      return "bg-red-100 text-red-800 border-red-200";
    case 4:
      return "bg-purple-100 text-purple-800 border-purple-200";
    case 3:
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case 2:
      return "bg-gray-100 text-gray-600 border-gray-200";
    case 1:
      return "bg-blue-100 text-blue-800 border-blue-200";
    case 0:
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-gray-50 text-gray-400 border-gray-100";
  }
};

export const getCustomerLevelIcon = (level: number): string => {
  switch (level) {
    case -1:
      return "⚠️";
    case 4:
      return "💎";
    case 3:
      return "🥇";
    case 2:
      return "🥈";
    case 1:
      return "👤";
    case 0:
      return "⭐";
    default:
      return "";
  }
};

// Districts list for filtering
export const districts = [
  "Dhaka",
  "Chittagong",
  "Rajshahi",
  "Sylhet",
  "Barisal",
  "Khulna",
  "Rangpur",
  "Mymensingh",
  "Comilla",
  "Feni",
  "Brahmanbaria",
  "Rangamati",
  "Noakhali",
  "Chandpur",
  "Lakshmipur",
  "Chattogram",
  "Coxs Bazar",
  "Bandarban",
  "Khagrachhari",
  "Bogura",
  "Joypurhat",
  "Naogaon",
  "Natore",
  "Nawabganj",
  "Pabna",
  "Sirajganj",
  "Dinajpur",
  "Gaibandha",
  "Kurigram",
  "Lalmonirhat",
  "Nilphamari",
  "Panchagarh",
  "Thakurgaon",
  "Habiganj",
  "Moulvibazar",
  "Sunamganj",
  "Narsingdi",
  "Gazipur",
  "Shariatpur",
  "Narayanganj",
  "Tangail",
  "Kishoreganj",
  "Manikganj",
  "Munshiganj",
  "Faridpur",
  "Gopalganj",
  "Madaripur",
  "Rajbari",
  "Jhalokati",
  "Patuakhali",
  "Pirojpur",
  "Barguna",
  "Bagerhat",
  "Chuadanga",
  "Jessore",
  "Jhenaidah",
  "Kushtia",
  "Magura",
  "Meherpur",
  "Narail",
  "Satkhira",
  "Jamalpur",
  "Netrokona",
  "Sherpur",
];
