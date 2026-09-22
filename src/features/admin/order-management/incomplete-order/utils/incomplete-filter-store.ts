import { IIncompleteOrderDoc } from "@/features/admin/orders/schema/incompleteOrderInterfaces";
import { create } from "zustand";

// Helper function to get default dates
const getDefaultDates = () => {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);

  // Format dates in local timezone to avoid UTC conversion issues
  const formatLocalDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  return {
    from: formatLocalDate(from),
    to: formatLocalDate(to),
  };
};

// Zustand store
// "all" shows every order regardless of notes; "has_note" / "no_note" filter
// to orders with at least one IncompleteOrderNote / with none at all.
export type HasNoteFilter = "all" | "has_note" | "no_note";

interface FilterState {
  from: string;
  to: string;
  status: string;
  query: string;
  limit: number;
  page: number;
  employee: string;
  hasNote: HasNoteFilter;
  selectedRows: IIncompleteOrderDoc[];
  setSelectedRows: (rows: IIncompleteOrderDoc[]) => void;
  setFrom: (from: string) => void;
  setTo: (to: string) => void;
  setStatus: (status: string) => void;
  setQuery: (query: string) => void;
  setLimit: (limit: number) => void;
  setPage: (page: number) => void;
  setEmployee: (employee: string) => void;
  setHasNote: (hasNote: HasNoteFilter) => void;
  setFilters: (
    filters: Partial<
      Pick<
        FilterState,
        "from" | "to" | "status" | "limit" | "page" | "employee" | "hasNote"
      >
    >
  ) => void;
  resetFilters: () => void;
  getDefaultDates: () => { from: string; to: string };
  selectedEmployeeId: string;
  setSelectedEmployeeId: (id: string) => void;
}

export const useIncompleteOrderFilterStore = create<FilterState>((set, get) => {
  const defaults = getDefaultDates();
  return {
    from: defaults.from,
    to: defaults.to,
    status: "new",
    limit: 10,
    page: 1,
    query: "",
    employee: "all",
    hasNote: "all",
    selectedRows: [],
    setSelectedRows: (rows) => set({ selectedRows: rows }),
    setFrom: (from) => set({ from, page: 1 }), // reset page on filter change
    setTo: (to) => set({ to, page: 1 }),
    setStatus: (status) => set({ status, page: 1 }),
    setQuery: (query) => set({ query, page: 1 }),
    setLimit: (limit) => set({ limit, page: 1 }),
    setPage: (page) => set({ page }),
    setEmployee: (employee) => set({ employee, page: 1 }),
    setHasNote: (hasNote) => set({ hasNote, page: 1 }),
    setFilters: (filters) => set({ ...filters }),
    resetFilters: () =>
      set({
        ...defaults,
        status: "new",
        limit: 10,
        page: 1,
        employee: "all",
        hasNote: "all",
      }),
    getDefaultDates: getDefaultDates,
    selectedEmployeeId: "",
    setSelectedEmployeeId: (id) => set({ selectedEmployeeId: id }),
  };
});
