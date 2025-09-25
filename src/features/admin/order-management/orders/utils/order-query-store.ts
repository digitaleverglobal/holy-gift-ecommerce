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
  productSlugs: string[];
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
    productSlugs: [],
    district: "",
    duplicateOrder: false,
  },
  setQuery: (updates) =>
    set((state) => ({ query: { ...state.query, ...updates } })),
  initializeQuery: (initial) =>
    set(() => ({ query: { ...initial } as OrderQueryState })),
}));
