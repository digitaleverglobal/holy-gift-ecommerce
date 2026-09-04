import { create } from "zustand";
import api from "@/lib/api";
import {
  FALLBACK_TRANSITIONS_BY_ACTS_AS,
  type ActsAsCategory,
} from "@/features/admin/orders/constants/order-constants";
import type {
  OrderStatusRegistryPayload,
  RegistryStatusConfig,
} from "@/features/admin/generalSettings/orderStatus/lib/orderStatusShared";
import type { IOrderStatus } from "@/features/admin/generalSettings/orderStatus/types/orderStatusTypes";
import type {
  CreateOrderStatusInput,
  UpdateOrderStatusInput,
} from "@/features/admin/generalSettings/orderStatus/validation/orderStatusValidation";

// ═══════════════════════════════════════════════════════════════
// ORDER STATUS STORE — client registry cache + settings CRUD
// ═══════════════════════════════════════════════════════════════
// Registry data (labels/colors/transitions for built-ins + customs) is fetched
// once from GET /api/admin/order-statuses/active, kept 60s (TTL), and
// revalidated after any status CRUD write. Components consume it via
// src/hooks/useOrderStatuses.ts. Registry data is never stored in the session
// token (plan §14) — it lives here and in the 60s server cache.

const REGISTRY_TTL_MS = 60_000;

export interface OrderStatusState {
  // ── Registry cache (all consumers) ─────────────────────────
  /** built-ins + customs, active AND inactive (resolve() needs them all) */
  statuses: RegistryStatusConfig[];
  /** Effective transition map (built-ins + active customs) */
  transitions: Record<string, string[]>;
  /** Sensible exits per acts_as for inactive/unknown slugs */
  fallbacks: Record<ActsAsCategory, string[]>;
  loadedAt: number | null;
  loading: boolean;
  error: string | null;

  // ── Settings list (custom statuses with live usage) ────────
  customStatuses: IOrderStatus[];
  customListLoading: boolean;
  customListError: string | null;

  // ── Actions ────────────────────────────────────────────────
  fetchRegistry: (force?: boolean) => Promise<void>;
  invalidateRegistry: () => void;
  fetchCustomStatuses: () => Promise<void>;
  createOrderStatus: (input: CreateOrderStatusInput) => Promise<IOrderStatus>;
  updateOrderStatus: (
    id: string,
    input: UpdateOrderStatusInput
  ) => Promise<IOrderStatus>;
  deleteOrderStatus: (id: string) => Promise<void>;
}

export const useOrderStatusStore = create<OrderStatusState>((set, get) => ({
  statuses: [],
  transitions: {},
  // Seeded with the code-owned acts_as defaults so dropdowns/validation behave
  // sensibly even before the first registry fetch resolves (plan §8 never-stuck).
  fallbacks: { ...FALLBACK_TRANSITIONS_BY_ACTS_AS },
  loadedAt: null,
  loading: false,
  error: null,

  customStatuses: [],
  customListLoading: false,
  customListError: null,

  fetchRegistry: async (force = false) => {
    if (!force && get().loadedAt && Date.now() - get().loadedAt! < REGISTRY_TTL_MS) return;

    set({ loading: true, error: null });
    try {
      const res = await api.get("/order-statuses/active");
      const payload = res.data?.data as OrderStatusRegistryPayload | undefined;
      set({
        statuses: payload?.statuses ?? [],
        transitions: payload?.transitions ?? {},
        fallbacks:
          payload?.fallbacks ?? ({} as Record<ActsAsCategory, string[]>),
        loadedAt: Date.now(),
        loading: false,
        error: null,
      });
    } catch (err: any) {
      set({
        loading: false,
        error:
          err?.message ||
          err?.response?.data?.error?.message ||
          "Failed to load order statuses",
      });
    }
  },

  invalidateRegistry: () => set({ loadedAt: null }),

  fetchCustomStatuses: async () => {
    set({ customListLoading: true, customListError: null });
    try {
      const res = await api.get("/order-statuses");
      set({
        customStatuses: res.data?.data ?? [],
        customListLoading: false,
        customListError: null,
      });
    } catch (err: any) {
      set({
        customListLoading: false,
        customListError:
          err?.message ||
          err?.response?.data?.error?.message ||
          "Failed to load custom statuses",
      });
    }
  },

  createOrderStatus: async (input) => {
    const res = await api.post("/order-statuses", input);
    await get().fetchRegistry(true);
    await get().fetchCustomStatuses();
    return res.data?.data as IOrderStatus;
  },

  updateOrderStatus: async (id, input) => {
    const res = await api.put(`/order-statuses/${id}`, input);
    await get().fetchRegistry(true);
    await get().fetchCustomStatuses();
    return res.data?.data as IOrderStatus;
  },

  deleteOrderStatus: async (id) => {
    await api.delete(`/order-statuses/${id}`);
    await get().fetchRegistry(true);
    await get().fetchCustomStatuses();
  },
}));

export function getOrderStatusErrorMessage(err: unknown): string {
  const error = err as any;
  return (
    error?.message ||
    error?.response?.data?.error?.message ||
    "Something went wrong. Please try again."
  );
}
