import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const WISHLIST_KEY = 'rj_shoes_wishlist_v1';

interface WishlistContextValue {
  ids: number[];
  toggleWishlist: (productId: number) => boolean;
  isWishlisted: (productId: number) => boolean;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextValue>({
  ids: [],
  toggleWishlist: () => false,
  isWishlisted: () => false,
  clearWishlist: () => {},
});

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_KEY);
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
    } catch {
      // ignore
    }
  }, [ids]);

  const toggleWishlist = useCallback(
    (productId: number) => {
      let added = false;
      setIds((prev) => {
        if (prev.includes(productId)) {
          added = false;
          return prev.filter((id) => id !== productId);
        }
        added = true;
        return [...prev, productId];
      });
      return added;
    },
    []
  );

  const isWishlisted = useCallback((productId: number) => ids.includes(productId), [ids]);
  const clearWishlist = useCallback(() => setIds([]), []);

  return (
    <WishlistContext.Provider value={{ ids, toggleWishlist, isWishlisted, clearWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
