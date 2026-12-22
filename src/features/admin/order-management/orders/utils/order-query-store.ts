import { create } from "zustand";
export interface OrderQueryState {
  ref: string;
  from: string | Date;
  to: string | Date;
  page: number;
  limit: number; // Add limit to the query state
  query: string; // Add search query to the state
  status: string[];
  employeeAction: string;
  orderSource: string[];
  orderTag: string[];
  orderCourier: string;
  courierSubmittedAtFrom: string | Date;
  courierSubmittedAtTo: string | Date;
  employee?: string;
  courierStatus?: string[];
  productIds: string[];
  courierSuccessRate?: string;
  /** "" | "all" | "unlinked" | "never_unlinked" */
  courierUnlinkStatus?: string;
  paymentStatus?: string;
  courierCharged?: string;
  website?: string;
  district?: string;
  thana?: string;
  printStatus?: string | undefined;
  duplicateOrder?: boolean;
  holdFollowUpFrom?: string | Date;
  holdFollowUpTo?: string | Date;
  // Add these new fields
  noteAddedAtFrom?: string | Date;
  noteAddedAtTo?: string | Date;
  // Order amount filters
  orderAmountMin?: string;
  orderAmountMax?: string;
  // Progress filter
  progressStatus?: string;
  // Order status added at filter
  orderStatusAddedAtFrom?: string | Date;
  orderStatusAddedAtTo?: string | Date;
  // Confirmed At filter (when the order was moved into "confirmed")
  confirmedAtFrom?: string | Date;
  confirmedAtTo?: string | Date;
  // Customer level filter
  customerLevel?: string;
  // 🔹 Facebook Ad Tracking filters
  fbAdAccountId?: string;
  fbCampaignId?: string;
  fbAdsetId?: string;
  fbAdId?: string;
  // Sell type filter
  sellType?: string;
  // 🎁 Spin & Win reward filter
  rewardType?: string;
}
// Search and page size already send page=1 in the URL themselves
const NON_FILTER_KEYS = new Set(["page", "limit", "query"]);

const sameValue = (a: unknown, b: unknown) =>
  Array.isArray(a) || Array.isArray(b)
    ? JSON.stringify(a ?? []) === JSON.stringify(b ?? [])
    : (a ?? "") === (b ?? "");

function hasValueChange(
  current: Partial<OrderQueryState>,
  updates: Partial<OrderQueryState>,
) {
  return Object.entries(updates).some(
    ([key, value]) => !sameValue(current[key as keyof OrderQueryState], value),
  );
}

/** Filter keys whose value `updates` actually changes. */
export function changedFilterKeys(
  current: Partial<OrderQueryState>,
  updates: Partial<OrderQueryState>,
): string[] {
  return Object.entries(updates)
    .filter(
      ([key, value]) =>
        !NON_FILTER_KEYS.has(key) &&
        !sameValue(current[key as keyof OrderQueryState], value),
    )
    .map(([key]) => key);
}

interface OrderQueryStore {
  query: OrderQueryState;
  setQuery: (updates: Partial<OrderQueryState>) => void;
  initializeQuery: (initial: Partial<OrderQueryState>) => void;
}

export const useOrderQueryStore = create<OrderQueryStore>((set) => ({
  query: {
    ref: "",
    from: "",
    to: "",
    page: 1,
    limit: 10, // Add default limit
    query: "", // Add default search query
    status: [],
    employeeAction: "",
    orderSource: [],
    orderTag: [],
    orderCourier: "",
    courierSubmittedAtFrom: "",
    courierSubmittedAtTo: "",
    employee: "",
    courierStatus: [],
    courierSuccessRate: "",
    courierUnlinkStatus: "",
    paymentStatus: "",
    courierCharged: "",
    website: "",
    printStatus: undefined,
    productIds: [],
    district: "",
    thana: "",
    duplicateOrder: false,
    holdFollowUpFrom: "",
    holdFollowUpTo: "",
    // Add these with empty defaults (no value inserted)
    noteAddedAtFrom: "",
    noteAddedAtTo: "",
    // Order amount filters
    orderAmountMin: "",
    orderAmountMax: "",
    // Progress filter
    progressStatus: "",
    // Order status added at filter
    orderStatusAddedAtFrom: "",
    orderStatusAddedAtTo: "",
    confirmedAtFrom: "",
    confirmedAtTo: "",
    // Customer level filter
    customerLevel: "",
    // Facebook Ad Tracking filters
    fbAdAccountId: "",
    fbCampaignId: "",
    fbAdsetId: "",
    fbAdId: "",
    sellType: "",
    rewardType: "",
  },
  setQuery: (updates) => {
    set((state) => {
      const changed = changedFilterKeys(state.query, updates);
      if (changed.length === 0 && !hasValueChange(state.query, updates)) {
        return state; // no re-render, no URL update
      }
      return {
        query: {
          ...state.query,
          ...updates,
          // A new filter result starts on page 1; page 4 of a narrower filter
          // is usually empty and looks like "no data".
          ...(changed.length > 0 && !("page" in updates) ? { page: 1 } : {}),
        },
      };
    });
  },
  initializeQuery: (initial) =>
    set(() => ({ query: { ...initial } as OrderQueryState })),
}));

// Updated getDefaultFilters to include hold follow up defaults
export const getDefaultFilters = (
  allCourier: { value: string }[] = [],
  allCourierSuccessRate: { value: string }[] = [],
  allPaymentStatus: { value: string }[] = [],
  allCourierCharged: { value: string }[] = [],
  allWebsites: { value: string }[] = [],
  allDistricts: { value: string }[] = []
) => {
  const now = new Date();
  const to = new Date(now);
  const from = new Date(now);
  from.setDate(from.getDate() - 29); // last 30 days including today
  const toStr = to.toISOString().slice(0, 10) + " 23:59:59";
  const fromStr = from.toISOString().slice(0, 10) + " 00:00:00";

  // Hold Follow Up defaults - today FULL 24 hours (00:00:00 to 23:59:59)
  const today = new Date();
  const holdFollowUpFromDate = new Date(today);
  holdFollowUpFromDate.setHours(0, 0, 0, 0);
  const holdFollowUpToDate = new Date(today);
  holdFollowUpToDate.setHours(23, 59, 59, 999);

  const holdFollowUpFromStr = holdFollowUpFromDate.toISOString();
  const holdFollowUpToStr = holdFollowUpToDate.toISOString();

  return {
    ref: "all",
    from: fromStr,
    to: toStr,
    page: 1,
    limit: 10, // Add default limit
    query: "", // Add default query
    status: [],
    employeeAction: "",
    orderSource: [],
    orderTag: [],
    orderCourier: allCourier.length ? allCourier[0].value : "",
    // courierSubmittedAtFrom: fromStr,
    // courierSubmittedAtTo: toStr,
    employee: "",
    courierStatus: [],
    productIds: [],
    courierSuccessRate: allCourierSuccessRate.length
      ? allCourierSuccessRate[0].value
      : "",
    courierUnlinkStatus: "",
    paymentStatus: allPaymentStatus.length ? allPaymentStatus[0].value : "",
    courierCharged: allCourierCharged.length ? allCourierCharged[0].value : "",
    website: allWebsites.length ? allWebsites[0].value : "",
    printStatus: undefined,
    district: allDistricts.length ? allDistricts[0].value : "",
    holdFollowUpFrom: "",
    holdFollowUpTo: "",
    // Add these with empty values (no default inserted)
    noteAddedAtFrom: "",
    noteAddedAtTo: "",
    // Order amount filters
    orderAmountMin: "",
    orderAmountMax: "",
    // Progress filter
    progressStatus: "",
    // Order status added at filter
    orderStatusAddedAtFrom: "",
    orderStatusAddedAtTo: "",
    confirmedAtFrom: "",
    confirmedAtTo: "",
    // Customer level filter
    customerLevel: "",
    // Facebook Ad Tracking filters
    fbAdAccountId: "",
    fbCampaignId: "",
    fbAdsetId: "",
    fbAdId: "",
    // Sell type filter
    sellType: "",
    // 🎁 Spin & Win reward filter
    rewardType: "",
  };
};
