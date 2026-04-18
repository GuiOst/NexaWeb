import {
  PropsWithChildren,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { findPlan } from "../lib/plans";
import { PlanType } from "../types/database";

export type CartPhoto = {
  id: string;
  title: string;
  previewUrl: string | null;
};

export type CartItem = {
  id: string;
  planType: PlanType;
  photos: CartPhoto[];
  totalCents: number;
  createdAt: string;
};

type CartContextValue = {
  cartItems: CartItem[];
  itemCount: number;
  totalCents: number;
  addItem: (planType: PlanType, photos: CartPhoto[]) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
};

const STORAGE_KEY = "nexaweb-cart";
const LEGACY_STORAGE_KEYS = ["handgesture-cart"];
const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: PropsWithChildren) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const saved =
      window.localStorage.getItem(STORAGE_KEY) ??
      LEGACY_STORAGE_KEYS.map((key) => window.localStorage.getItem(key)).find(
        Boolean,
      );

    if (!saved) {
      return;
    }

    try {
      const parsed = JSON.parse(saved) as CartItem[];
      setCartItems(parsed);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      LEGACY_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
      LEGACY_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cartItems));
  }, [cartItems]);

  const value = useMemo<CartContextValue>(
    () => ({
      cartItems,
      itemCount: cartItems.reduce((total, item) => total + item.photos.length, 0),
      totalCents: cartItems.reduce((total, item) => total + item.totalCents, 0),
      addItem: (planType, photos) => {
        const plan = findPlan(planType);

        setCartItems((current) => [
          ...current,
          {
            id: crypto.randomUUID(),
            planType,
            photos,
            totalCents: plan.priceCents,
            createdAt: new Date().toISOString(),
          },
        ]);
      },
      removeItem: (itemId) => {
        setCartItems((current) => current.filter((item) => item.id !== itemId));
      },
      clearCart: () => {
        setCartItems([]);
      },
    }),
    [cartItems],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart deve ser usado dentro de CartProvider.");
  }

  return context;
}
