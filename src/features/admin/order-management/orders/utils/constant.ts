import {
  BUILTIN_ORDER_STATUSES,
  BUILTIN_STATUS_TRANSITIONS,
} from "@/features/admin/orders/constants/order-constants";

// Derived from the canonical built-in list (single source of truth).
// These re-exports stay for backward compatibility — consumers migrate to the
// OrderStatusRegistry / useOrderStatuses hook in Phase 3.
export const allStatus = BUILTIN_ORDER_STATUSES.map(({ value, label }) => ({
  value,
  label,
}));
export const allOrderSouces = [
  { value: "No Souce", label: "No Souce" },
  { value: "Landing Page", label: "Landing Page" },
  { value: "Mobile Call", label: "Mobile Call" },
  { value: "Messenger", label: "Messenger" },
  { value: "WhatsApp", label: "WhatsApp" },
];
export const allOrderTag = [{ value: "No Tag", label: "No Tag" }];

export const allCourier = [
  { value: "All Courier", label: "All Courier" },
  { value: "steadfast", label: "Steadfast" },
  { value: "redx", label: "RedX" },
  { value: "pathao", label: "Pathao" },
  { value: "paperfly", label: "Paperfly" },
  { value: "others", label: "Others" },
];
export const allCourierStatus = [
  { label: "Pending", value: "pending" },
  { label: "Delivered Approval Pending", value: "delivered_approval_pending" },
  {
    label: "Partial Delivered Approval Pending",
    value: "partial_delivered_approval_pending",
  },
  { label: "Cancelled Approval Pending", value: "cancelled_approval_pending" },
  { label: "Unknown Approval Pending", value: "unknown_approval_pending" },
  { label: "Delivered", value: "delivered" },
  { label: "Partial Delivered", value: "partial_delivered" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Hold", value: "hold" },
  { label: "In Review", value: "in_review" },
  { label: "Unknown", value: "unknown" },
];
export const allCourierSuccessRate = [
  { value: "All", label: "All" },
  { value: "10", label: "Greater Than 10" },
  { value: "20", label: "Greater Than 20" },
  { value: "30", label: "Greater Than 30" },
  { value: "40", label: "Greater Than 40" },
  { value: "50", label: "Greater Than 50" },
  { value: "60", label: "Greater Than 60" },
  { value: "70", label: "Greater Than 70" },
  { value: "80", label: "Greater Than 80" },
  { value: "90", label: "Greater Than 90" },
  { value: "100", label: "100 Percent" },
  { value: "lower-90", label: "Lower Than 90" },
  { value: "lower-80", label: "Lower Than 80" },
  { value: "lower-70", label: "Lower Than 70" },
  { value: "lower-60", label: "Lower Than 60" },
  { value: "lower-50", label: "Lower Than 50" },
  { value: "lower-40", label: "Lower Than 40" },
  { value: "lower-30", label: "Lower Than 30" },
];
// Courier unlink reporting filter — "has this order ever been pulled back out
// of a courier?" (courier_unlinked flag, independent of the current status)
export const allCourierUnlinkStatus = [
  { value: "all", label: "All" },
  { value: "unlinked", label: "Previously Unlinked" },
  { value: "never_unlinked", label: "Never Unlinked" },
];
export const allCourierCharged = [
  { value: "all", label: "All" },
  { value: "Yes", label: "Yes" },
  { value: "No", label: "No" },
];

// Import Bangladesh cities from the location data
import { bangladeshCities } from "@/features/client/product/lib/bangladesh-locations";

const districts = [
  "All District",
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

// Create district options using bangladeshCities with "All District" option
export const allDistricts = [
  { value: "All District", label: "All District" },
  ...bangladeshCities.map((district) => ({
    value: district,
    label: district,
  })),
];
export const allPaymentStatus = [
  "all",
  "unpaid",
  "partial",
  "paid",
  "refunded",
].map((status) => ({
  value: status,
  label: status.charAt(0).toUpperCase() + status.slice(1),
}));
// Status tab buttons / table status column / bulk-change modal labels.
// Derived from the canonical built-in list, preserving the historical tab
// order including the special "hold_follow_up" pseudo-tab (it is a follow-up
// date filter view, not a status).
export const orderStatus: Record<string, string> = Object.fromEntries(
  BUILTIN_ORDER_STATUSES.flatMap(({ value, label }) =>
    value === "hold"
      ? [
          [value, label] as const,
          ["hold_follow_up", "Hold Follow Up"] as const,
        ]
      : [[value, label] as const]
  )
);

// Status transition mapping for validation — single canonical matrix.
// Note: in_courier status should ONLY be set automatically when orders are
// successfully sent to Steadfast. Manual status change to in_courier is NOT
// allowed to prevent data inconsistency (kept out of all target lists).
export { BUILTIN_STATUS_TRANSITIONS as STATUS_TRANSITIONS };
export const orderManagementQueryKeysName = [
  "from",
  "to",
  "page",
  "status",
  "orderSource",
  "orderTag",
  "orderCourier",
  "courierSubmittedAtFrom",
  "courierSubmittedAtTo",
  "employee",
  "courierStatus",
  "productIds",
  "courierSuccessRate",
  "courierUnlinkStatus",
  "paymentStatus",
  "courierCharged",
  "district",
  "duplicateOrder",
  "query",
  "limit",
  "holdFollowUpFrom",
  "holdFollowUpTo",
  "noteAddedAtFrom",
  "noteAddedAtTo",
  "printStatus",
  "orderAmountMin",
  "orderAmountMax",
  "progressStatus",
  "orderStatusAddedAtFrom",
  "orderStatusAddedAtTo",
  "customerLevel",
  "ref",
  "thana",
  "includeCourierHistory", // Optional: fetch courier history (expensive external API call)
  // Facebook Ad Tracking filters
  "fbAdAccountId",
  "fbCampaignId",
  "fbAdsetId",
  "fbAdId",
  // Sell type filter
  "sellType",
  // 🎁 Spin & Win reward filter
  "rewardType",
];

/** Order Source / Reward filter options for the order list. */
export const allRewardTypes = [
  { value: "all", label: "All Orders" },
  { value: "normal", label: "Normal Order" },
  { value: "spin_and_win", label: "Spin & Win" },
  { value: "spin_discount", label: "Spin & Win Discount" },
  { value: "spin_free_product", label: "Spin & Win Free Product" },
];
