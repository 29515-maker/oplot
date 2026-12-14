import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { CartItem, MenuItem, NoodleType, SpiceLevel } from '../types';

const CART_STORAGE_KEY = 'paithong_cart_v1';

interface CartContextValue {
  items: CartItem[];
  totalBowls: number;
  totalAmount: number;
  addItem: (params: {
    menuItem: MenuItem;
    noodleType: NoodleType;
    spiceLevel: SpiceLevel;
    notes: string;
    quantity: number;
  }) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const addItem = useCallback(
    (params: {
      menuItem: MenuItem;
      noodleType: NoodleType;
      spiceLevel: SpiceLevel;
      notes: string;
      quantity: number;
    }) => {
      const normalizedNotes = params.notes.trim();
      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (item) =>
            item.menuItem.id === params.menuItem.id &&
            item.noodleType === params.noodleType &&
            item.spiceLevel === params.spiceLevel &&
            item.notes === normalizedNotes
        );

        if (existingIndex >= 0) {
          const next = [...prev];
          next[existingIndex] = {
            ...next[existingIndex],
            quantity: next[existingIndex].quantity + params.quantity,
          };
          return next;
        }

        const newItem: CartItem = {
          cartItemId: `${params.menuItem.id}_${Date.now()}_${Math.random()
            .toString(36)
            .slice(2, 7)}`,
          menuItem: params.menuItem,
          noodleType: params.noodleType,
          spiceLevel: params.spiceLevel,
          notes: normalizedNotes,
          quantity: params.quantity,
        };
        return [...prev, newItem];
      });
    },
    []
  );

  const updateQuantity = useCallback((cartItemId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((cartItemId: string) => {
    setItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalBowls = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const totalAmount = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + item.menuItem.price * item.quantity,
        0
      ),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalBowls,
        totalAmount,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
