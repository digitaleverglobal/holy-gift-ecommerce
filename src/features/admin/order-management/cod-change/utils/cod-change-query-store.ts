import { create } from "zustand";

export interface CODChangeQueryState {
  ref: string;
  from: string | Date;
  to: string | Date;
  page: number;
  limit: number;
  query: string;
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
  thana?: string;
  printStatus?: string | undefined;
  duplicateOrder?: boolean;
  holdFollowUpFrom?: string | Date;
  holdFollowUpTo?: string | Date;
  noteAddedAtFrom?: string | Date;
  noteAddedAtTo?: string | Date;
  orderAmountMin?: string;
  orderAmountMax?: string;
  progressStatus?: string;
  orderStatusAddedAtFrom?: string | Date;
  orderStatusAddedAtTo?: string | Date;
  customerLevel?: string;
}

interface CODChangeQueryStore {
  query: CODChangeQueryState;
  setQuery: (updates: Partial<CODChangeQueryState>) => void;
  initializeQuery: (initial: Partial<CODChangeQueryState>) => void;
}

export const useCODChangeQueryStore = create<CODChangeQueryStore>((set) => ({
  query: {
    ref: "all",
    from: "",
    to: "",
    page: 1,
    limit: 10,
    query: "",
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
    printStatus: undefined,
    productIds: [],
    district: "",
    thana: "",
    duplicateOrder: false,
    holdFollowUpFrom: "",
    holdFollowUpTo: "",
    noteAddedAtFrom: "",
    noteAddedAtTo: "",
    orderAmountMin: "",
    orderAmountMax: "",
    progressStatus: "",
    orderStatusAddedAtFrom: "",
    orderStatusAddedAtTo: "",
    customerLevel: "",
  },
  setQuery: (updates) => {
    set((state) => ({ query: { ...state.query, ...updates } }));
  },
  initializeQuery: (initial) =>
    set(() => ({ query: { ...initial } as CODChangeQueryState })),
}));

export const getCODChangeDefaultFilters = () => {
  const now = new Date();
  const to = new Date(now);
  const from = new Date(now);
  from.setDate(from.getDate() - 29);
  const toStr = to.toISOString().slice(0, 10) + " 23:59:59";
  const fromStr = from.toISOString().slice(0, 10) + " 00:00:00";

  return {
    ref: "all",
    from: fromStr,
    to: toStr,
    page: 1,
    limit: 10,
    query: "",
    status: [],
    employeeAction: "",
    orderSource: [],
    orderTag: [],
    orderCourier: "",
    courierSubmittedAtFrom: fromStr,
    courierSubmittedAtTo: toStr,
    employee: "",
    courierStatus: [],
    productIds: [],
    courierSuccessRate: "",
    paymentStatus: "",
    courierCharged: "",
    website: "",
    printStatus: undefined,
    district: "",
    holdFollowUpFrom: "",
    holdFollowUpTo: "",
    noteAddedAtFrom: "",
    noteAddedAtTo: "",
    orderAmountMin: "",
    orderAmountMax: "",
    progressStatus: "",
    orderStatusAddedAtFrom: "",
    orderStatusAddedAtTo: "",
    customerLevel: "",
  };
};
