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
interface FilterState {
  from: string;
  to: string;
  status: string;
  setFrom: (from: string) => void;
  setTo: (to: string) => void;
  setStatus: (status: string) => void;
  setFilters: (
    filters: Partial<Pick<FilterState, "from" | "to" | "status">>
  ) => void;
  resetFilters: () => void;
  getDefaultDates: () => {
    from: string;
    to: string;
  };
}

export const useIncompleteOrderFilterStore = create<FilterState>((set) => {
  const defaults = getDefaultDates();
  return {
    from: defaults.from,
    to: defaults.to,
    status: "all",
    setFrom: (from) => set({ from }),
    setTo: (to) => set({ to }),
    setStatus: (status) => set({ status }),
    setFilters: (filters) => set(filters),
    resetFilters: () => set({ ...defaults, status: "all" }),
    getDefaultDates: getDefaultDates,
  };
});
