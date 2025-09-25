import { create } from "zustand";
import { OrderDetailsProps } from "../types";

interface TableState {
  expandedRowId: string | null;
  setExpandedRowId: (id: string | null) => void;
  limit: number;
  setLimit: (limit: number) => void;
  searchValue: string;
  setSearchValue: (val: string) => void;
  selectedEmployeeId: string;
  setSelectedEmployeeId: (id: string) => void;
  selectedRows: OrderDetailsProps[];
  setSelectedRows: (rows: OrderDetailsProps[]) => void;
}

export const useTableStore = create<TableState>((set) => ({
  expandedRowId: null,
  setExpandedRowId: (id) => set({ expandedRowId: id }),
  limit: 10,
  setLimit: (limit) => set({ limit }),
  searchValue: "",
  setSearchValue: (val) => set({ searchValue: val }),
  selectedEmployeeId: "",
  setSelectedEmployeeId: (id) => set({ selectedEmployeeId: id }),
  selectedRows: [],
  setSelectedRows: (rows) => set({ selectedRows: rows }),
}));
