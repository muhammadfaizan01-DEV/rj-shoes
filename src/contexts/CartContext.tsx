import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Product } from '../types';

const STORAGE_KEY = 'rj_shoes_cart_v1';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  quickAddProduct: Product | null;
  openQuickAdd: (product: Product) => void;
  closeQuickAdd: () => void;
  addToCart: (product: Product, opts?: { size?: string; color?: string; quantity?: number; openDrawer?: boolean }) => void;
  updateQuantity: (productId: number, size: string, color: string, quantity: number) => void;
  removeItem: (productId: number, size: string, color: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickAddProduct, setQuickAddProduct] = useState<Product | null>(null);

  const openQuickAdd = useCallback((product: Product) => setQuickAddProduct(product), []);
  const closeQuickAdd = useCallback(() => setQuickAddProduct(null), []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const addToCart = useCallback(
    (
      product: Product,
      opts?: { size?: string; color?: string; quantity?: number; openDrawer?: boolean }
    ) => {
      const chosenSize = opts?.size || product.sizes[0] || 'Standard';
      const chosenColor = opts?.color || product.colors[0] || 'Default';
      const qtyToAdd = Math.max(1, opts?.quantity || 1);

      setItems((prev) => {
        const idx = prev.findIndex(
          (i) => i.product_id === product.id && i.size === chosenSize && i.color === chosenColor
        );
        if (idx >= 0) {
          const next = [...prev];
          const updatedQty = Math.min(product.stock || 99, next[idx].quantity + qtyToAdd);
          next[idx] = { ...next[idx], quantity: updatedQty, price: product.price, max_stock: product.stock };
          return next;
        }
        return [
          ...prev,
          {
            product_id: product.id,
            slug: product.slug,
            name: product.name,
            urdu_name: product.urdu_name,
            price: product.price,
            image_url: product.image_url,
            size: chosenSize,
            color: chosenColor,
            quantity: Math.min(product.stock || 99, qtyToAdd),
            max_stock: product.stock,
          },
        ];
      });

      if (opts?.openDrawer !== false) {
        setDrawerOpen(true);
      }
    },
    []
  );

  const updateQuantity = useCallback((productId: number, size: string, color: string, quantity: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.product_id === productId && item.size === size && item.color === color) {
            return { ...item, quantity: Math.min(item.max_stock || 99, quantity) };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((productId: number, size: string, color: string) => {
    setItems((prev) =>
      prev.filter((i) => !(i.product_id === productId && i.size === size && i.color === color))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((sum, i) => sum + i.price * i.quantity, 0), [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        drawerOpen,
        setDrawerOpen,
        quickAddProduct,
        openQuickAdd,
        closeQuickAdd,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
