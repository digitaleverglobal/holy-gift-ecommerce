import { create } from "zustand";
import axios from "axios";
import {
  CreateDeliveryPartnerData,
  DeliveryPartner,
  DeliveryPartnerResponse,
} from "@/features/admin/deliveryPartners/types/deliveryPartners.types";
// import { cookies } from "next/headers";

interface DeliveryPartnersState {
  deliveryPartners: DeliveryPartner[];
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    name: string | null;
    is_active: boolean | null;
    search: string;
  };

  // Actions
  fetchDeliveryPartners: (params?: {
    page?: number;
    limit?: number;
    is_active?: boolean;
    search?: string;
  }) => Promise<void>;
  createDeliveryPartner: (data: CreateDeliveryPartnerData) => Promise<void>;
  updateDeliveryPartner: (
    id: string,
    data: Partial<CreateDeliveryPartnerData>,
  ) => Promise<void>;
  deleteDeliveryPartner: (id: string) => Promise<void>;
  updateStatus: (id: string, is_active: boolean, name: string) => Promise<void>;
  setFilters: (filters: Partial<DeliveryPartnersState["filters"]>) => void;
  clearError: () => void;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://kafelamart.com/api";

export const useDeliveryPartnersStore = create<DeliveryPartnersState>(
  (set, get) => ({
    deliveryPartners: [],
    loading: false,
    error: null,
    pagination: {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    },
    filters: {
      name: null,
      is_active: null,
      search: "",
    },

    fetchDeliveryPartners: async (params = {}) => {
      set({ loading: true, error: null });
      try {
        const queryParams = new URLSearchParams();

        // const token = (await cookies()).get("token");
        if (params.page) queryParams.append("page", params.page.toString());
        if (params.limit) queryParams.append("limit", params.limit.toString());
        if (params.is_active !== undefined)
          queryParams.append("is_active", params.is_active.toString());
        if (params.search) queryParams.append("search", params.search);

        const response = await axios.get<DeliveryPartnerResponse>(
          `${API_BASE_URL}/delivery-partners?${queryParams.toString()}`,
        );
        console.log("queryParams:", queryParams.toString());
        console.log("Delivery partners fetched:", response);

        // {{base_url}}/delivery-partners?page=1&limit=10&sort=created_at&order=desc
        set({
          deliveryPartners: response.data.data.delivery_partners,
          pagination: response.data.data.pagination,
          filters: {
            ...get().filters,
            name: response.data.data.filters.name,
            is_active: response.data.data.filters.is_active,
          },
          loading: false,
        });
      } catch (error: any) {
        set({
          error:
            error.response?.data?.error.message ||
            "Failed to fetch delivery partners",
          loading: false,
        });
      }
    },

    createDeliveryPartner: async (data) => {
      set({ loading: true, error: null });
      try {
        await axios.post(`${API_BASE_URL}/delivery-partners`, data);
        await get().fetchDeliveryPartners();
      } catch (error: any) {
        set({
          error:
            error.response?.data?.error.message ||
            "Failed to create delivery partner",
          loading: false,
        });
        throw error;
      }
    },

    updateDeliveryPartner: async (id, data) => {
      set({ loading: true, error: null });
      try {
        await axios.put(`${API_BASE_URL}/delivery-partners/${id}`, data);
        await get().fetchDeliveryPartners();
      } catch (error: any) {
        set({
          error:
            error.response?.data?.error.message ||
            "Failed to update delivery partner",
          loading: false,
        });
        throw error;
      }
    },

    deleteDeliveryPartner: async (id) => {
      set({ loading: true, error: null });
      try {
        await axios.delete(`${API_BASE_URL}/delivery-partners/${id}`);
        await get().fetchDeliveryPartners();
      } catch (error: any) {
        set({
          error:
            error.response?.data?.error.message ||
            "Failed to delete delivery partner",
          loading: false,
        });
        throw error;
      }
    },

    updateStatus: async (id, is_active, name) => {
      try {
        console.log("Updating status for ID:", id, "to", is_active);
        const res = await axios.put(`${API_BASE_URL}/delivery-partners/${id}`, {
          name,
          is_active,
        });
        console.log("Status update response:", res);
        await get().fetchDeliveryPartners();
      } catch (error: any) {
        set({
          error:
            error.response?.data?.error.message || "Failed to update status",
        });
        throw error;
      }
    },

    setFilters: (newFilters) => {
      set((state) => ({
        filters: { ...state.filters, ...newFilters },
      }));
    },

    clearError: () => set({ error: null }),
  }),
);
