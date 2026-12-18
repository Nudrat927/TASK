import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import type { CartItem, Product } from '../types';

const CART_STORAGE_KEY = 'kestrel_cart_v1';

interface CartContextValue {
  items: CartItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  totalItems: number;
  subtotal: number;
  addToCart: (product: Product, qty?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  syncProductStock: (products: Product[]) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const addToCart = useCallback((product: Product, qty = 1) => {
    if (product.quantity <= 0) {
      toast.error('This product is currently out of stock.');
      return;
    }

    setItems((prev) => {
      const existing = prev.find((i) => i.product._id === product._id);
      const currentQty = existing ? existing.quantity : 0;
      const desiredQty = currentQty + qty;

      if (desiredQty > product.quantity) {
        toast.error(`Maximum available stock reached (${product.quantity} units).`);
        if (existing) {
          return prev.map((i) =>
            i.product._id === product._id ? { ...i, product, quantity: product.quantity } : i
          );
        }
        return [...prev, { product, quantity: product.quantity }];
      }

      toast.success(`Added ${product.name} to cart`);
      if (existing) {
        return prev.map((i) =>
          i.product._id === product._id ? { ...i, product, quantity: desiredQty } : i
        );
      }
      return [...prev, { product, quantity: qty }];
    });
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.product._id !== productId);
      }
      return prev.map((i) => {
        if (i.product._id !== productId) return i;
        const capped = Math.min(quantity, i.product.quantity);
        if (quantity > i.product.quantity) {
          toast.error(`Only ${i.product.quantity} units available in stock.`);
        }
        return { ...i, quantity: Math.max(1, capped) };
      });
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.product._id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const syncProductStock = useCallback((products: Product[]) => {
    const prodMap = new Map(products.map((p) => [p._id, p]));
    setItems((prev) =>
      prev
        .map((item) => {
          const fresh = prodMap.get(item.product._id);
          if (!fresh) return null;
          if (fresh.quantity <= 0) return null;
          return {
            product: fresh,
            quantity: Math.min(item.quantity, fresh.quantity),
          };
        })
        .filter((item): item is CartItem => item !== null)
    );
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        totalItems,
        subtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        syncProductStock,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
