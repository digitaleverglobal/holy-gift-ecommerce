import { create } from "zustand";

export interface OrderQueryState {
  ref: string;
  from: string | Date;
  to: string | Date;
  page: number;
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
  paymentStatus?: string;
  courierCharged?: string;
  website?: string;
  district?: string;
  printStatus?: string;
  duplicateOrder?: boolean;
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
    paymentStatus: "",
    courierCharged: "",
    website: "",
    printStatus: "",
    productIds: [],
    district: "",
    duplicateOrder: false,
  },
  setQuery: (updates) => {
    console.log({ updates });
    set((state) => ({ query: { ...state.query, ...updates } }));
  },
  initializeQuery: (initial) =>
    set(() => ({ query: { ...initial } as OrderQueryState })),
}));

// Move getDefaultFilters here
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
  return {
    ref: "all",
    from: fromStr,
    to: toStr,
    page: 1,
    status: [],
    employeeAction: "",
    orderSource: [],
    orderTag: [],
    orderCourier: allCourier.length ? allCourier[0].value : "",
    courierSubmittedAtFrom: fromStr,
    courierSubmittedAtTo: toStr,
    employee: "",
    courierStatus: [],
    productIds: [],
    courierSuccessRate: allCourierSuccessRate.length
      ? allCourierSuccessRate[0].value
      : "",
    paymentStatus: allPaymentStatus.length ? allPaymentStatus[0].value : "",
    courierCharged: allCourierCharged.length ? allCourierCharged[0].value : "",
    website: allWebsites.length ? allWebsites[0].value : "",
    printStatus: "",
    district: allDistricts.length ? allDistricts[0].value : "",
  };
};
