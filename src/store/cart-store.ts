import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

// Lightweight cart item - only stores IDs and quantity
export interface CartItem {
  product_variant_id: string;
  product_id: string;
  quantity: number;
  selected_attributes?: {
    attribute_id: string;
    attribute_item_id: string;
  }[];
}

interface CartState {
  items: CartItem[];
  sessionId: string | null;
  isOpen: boolean;

  // Actions
  addItem: (item: CartItem) => void;
  removeItem: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  setSessionId: (sessionId: string) => void;
  toggleCart: () => void;
  openCart: () => void;
  closeCart: () => void;

  // Computed
  getItemCount: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      sessionId: null,
      isOpen: false,

      addItem: (item) => {
        set((state) => {
          const existingItemIndex = state.items.findIndex(
            (i) => i.product_variant_id === item.product_variant_id,
          );

          if (existingItemIndex > -1) {
            // Update quantity if item exists
            const newItems = [...state.items];
            newItems[existingItemIndex].quantity += item.quantity;
            return { items: newItems };
          } else {
            // Add new item
            return { items: [...state.items, item] };
          }
        });
      },

      removeItem: (variantId) => {
        set((state) => ({
          items: state.items.filter(
            (item) => item.product_variant_id !== variantId,
          ),
        }));
      },

      updateQuantity: (variantId, quantity) => {
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter(
                (item) => item.product_variant_id !== variantId,
              ),
            };
          }

          const newItems = state.items.map((item) =>
            item.product_variant_id === variantId
              ? { ...item, quantity }
              : item,
          );
          return { items: newItems };
        });
      },

      clearCart: () => set({ items: [] }),

      setSessionId: (sessionId) => set({ sessionId }),

      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

      openCart: () => set({ isOpen: true }),

      closeCart: () => set({ isOpen: false }),

      getItemCount: () => {
        const state = get();
        return state.items.reduce((total, item) => total + item.quantity, 0);
      },
    }),
    {
      name: "cart-storage",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
