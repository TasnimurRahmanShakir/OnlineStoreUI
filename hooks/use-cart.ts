import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { CartItem, CartState } from "@/lib/types";
import { toast } from "sonner";
import { syncCartAction } from "@/app/actions/cart";
import { checkStockAction } from "@/app/actions/product";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const debounce = <T extends (...args: any[]) => any>(func: T, wait: number) => {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
};

type CartStore = CartState & {
  lastSyncedItems: CartItem[];
  shippingCost: number;
  setShippingCost: (cost: number) => void;
};

const isSameCartLine = (item: CartItem, productId: string, variantId?: string) =>
  item.productId === productId && (item.variantId ?? null) === (variantId ?? null);

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => {
      const performSync = async (items: CartItem[], userId: string) => {
        try {
          const response = await syncCartAction(items, userId);
          if (!response.success) {
            throw new Error(response.error || "Sync failed");
          }
          set({ lastSyncedItems: items });
        } catch {
          toast.error("Failed to sync cart with server. Reverting changes.");
          set({ items: get().lastSyncedItems });
        }
      };

      const debouncedSync = debounce(performSync, 500);

      return {
        items: [],
        lastSyncedItems: [],
        isOpen: false,

        addItem: async (item, userId?) => {
          const { items } = get();
          const existingIdx = items.findIndex((i) =>
            isSameCartLine(i, item.productId, item.variantId),
          );

          const newQuantity =
            existingIdx > -1
              ? items[existingIdx].quantity + item.quantity
              : item.quantity;

          const stockCheck = await checkStockAction(
            item.productId,
            item.variantId,
            newQuantity,
          );

          if (!stockCheck.success || !stockCheck.available) {
            toast.error(
              stockCheck.message || "Requested quantity not available",
            );
            return false;
          }

          const newItems = items.map((i, idx) =>
            idx === existingIdx ? { ...i, quantity: newQuantity } : i,
          );
          if (existingIdx === -1) newItems.push(item);

          set({ items: newItems, isOpen: true });

          if (userId) debouncedSync(newItems, userId);
          return true;
        },

        removeItem: (productId, userId?, variantId?) => {
          const newItems = get().items.filter(
            (i) => !isSameCartLine(i, productId, variantId),
          );
          set({ items: newItems });
          if (userId) debouncedSync(newItems, userId);
        },

        updateQuantity: async (productId, quantity, userId?, variantId?) => {
          if (quantity <= 0) {
            get().removeItem(productId, userId, variantId);
            return;
          }

          const { items } = get();
          const currentItem = items.find((i) =>
            isSameCartLine(i, productId, variantId),
          );

          if (currentItem && quantity > currentItem.quantity) {
            const stockCheck = await checkStockAction(
              productId,
              variantId,
              quantity,
            );
            if (!stockCheck.success || !stockCheck.available) {
              toast.error(
                stockCheck.message || "Requested quantity not available",
              );
              return;
            }
          }

          const newItems = items.map((i) =>
            isSameCartLine(i, productId, variantId) ? { ...i, quantity } : i,
          );
          set({ items: newItems });
          if (userId) debouncedSync(newItems, userId);
        },

        clearCart: (userId?) => {
          set({ items: [], lastSyncedItems: [] });
          if (userId) debouncedSync([], userId);
        },

        toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
        shippingCost: 0,
        setShippingCost: (cost: number) => set({ shippingCost: cost }),
        syncCart: async (userId: string) => {
          await performSync(get().items, userId);
        },
      };
    },
    {
      name: "cart-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        shippingCost: state.shippingCost,
        lastSyncedItems: state.lastSyncedItems,
      }),
    },
  ),
);
