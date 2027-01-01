import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext.jsx';

const CART_STORAGE_KEY = 'canteen_portal_cart_v1';
const MAX_ITEM_QTY = 20;
const EMPTY_CART = { vendor: null, items: [] };

const CartContext = createContext(null);

function readStoredCart() {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return EMPTY_CART;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
      return EMPTY_CART;
    }
    const items = parsed.items
      .filter(
        (it) =>
          it &&
          typeof it.itemId === 'string' &&
          typeof it.name === 'string' &&
          Number.isInteger(it.price) &&
          it.price >= 1 &&
          Number.isInteger(it.qty) &&
          it.qty >= 1
      )
      .map((it) => ({
        itemId: it.itemId,
        name: it.name,
        price: it.price,
        isVeg: Boolean(it.isVeg),
        category: typeof it.category === 'string' ? it.category : '',
        qty: Math.min(it.qty, MAX_ITEM_QTY),
      }));

    if (items.length === 0 || !parsed.vendor || typeof parsed.vendor.id !== 'string') {
      return EMPTY_CART;
    }

    return {
      vendor: {
        id: parsed.vendor.id,
        shopName: String(parsed.vendor.shopName || 'Vendor'),
        canteenName: String(parsed.vendor.canteenName || ''),
        isOpen: Boolean(parsed.vendor.isOpen),
      },
      items,
    };
  } catch {
    return EMPTY_CART;
  }
}

function toCartVendor(vendor) {
  return {
    id: vendor.id,
    shopName: vendor.shopName,
    canteenName: vendor.canteen?.name || vendor.canteenName || '',
    isOpen: Boolean(vendor.isOpen),
  };
}

function toCartItem(item, qty = 1) {
  return {
    itemId: item.id,
    name: item.name,
    price: item.price,
    isVeg: Boolean(item.isVeg),
    category: item.category || '',
    qty: Math.min(Math.max(1, Math.floor(qty)), MAX_ITEM_QTY),
  };
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(() => readStoredCart());
  const prevUserIdRef = useRef(undefined);

  // Sync cart changes to localStorage so it survives page refreshes.
  useEffect(() => {
    try {
      if (cart.items.length === 0) {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      } else {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      }
    } catch {
      // Ignore storage quota / privacy-mode errors so UI stays usable.
    }
  }, [cart]);

  // Clear the cart when logging out or switching accounts. Wait until authLoading
  // finishes so refreshing the page does not wipe the saved cart while /auth/me loads.
  useEffect(() => {
    if (authLoading) return;
    const currentUserId = user?.id ?? null;
    const prevUserId = prevUserIdRef.current;

    if (prevUserId !== undefined && prevUserId !== currentUserId) {
      setCart(EMPTY_CART);
      try {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      } catch {
        // Ignore storage errors.
      }
    }
    prevUserIdRef.current = currentUserId;
  }, [user, authLoading]);

  const addItem = useCallback(
    (vendor, item) => {
      if (cart.vendor && cart.items.length > 0 && cart.vendor.id !== vendor.id) {
        return { needsSwitch: true };
      }

      setCart((prev) => {
        if (prev.vendor && prev.items.length > 0 && prev.vendor.id !== vendor.id) {
          return prev;
        }
        const existing = prev.items.find((it) => it.itemId === item.id);
        const nextItems = existing
          ? prev.items.map((it) =>
              it.itemId === item.id ? { ...it, qty: Math.min(it.qty + 1, MAX_ITEM_QTY) } : it
            )
          : [...prev.items, toCartItem(item, 1)];

        return {
          vendor: toCartVendor(vendor),
          items: nextItems,
        };
      });

      return { needsSwitch: false };
    },
    [cart.vendor, cart.items.length]
  );

  const replaceCartWithItem = useCallback((vendor, item) => {
    setCart({
      vendor: toCartVendor(vendor),
      items: [toCartItem(item, 1)],
    });
  }, []);

  const updateQty = useCallback((itemId, nextQty) => {
    const qty = Math.floor(Number(nextQty));
    setCart((prev) => {
      if (!Number.isFinite(qty) || qty <= 0) {
        const remaining = prev.items.filter((it) => it.itemId !== itemId);
        return remaining.length === 0 ? EMPTY_CART : { ...prev, items: remaining };
      }
      const clamped = Math.min(qty, MAX_ITEM_QTY);
      return {
        ...prev,
        items: prev.items.map((it) => (it.itemId === itemId ? { ...it, qty: clamped } : it)),
      };
    });
  }, []);

  const removeItem = useCallback((itemId) => {
    setCart((prev) => {
      const remaining = prev.items.filter((it) => it.itemId !== itemId);
      return remaining.length === 0 ? EMPTY_CART : { ...prev, items: remaining };
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart(EMPTY_CART);
  }, []);

  const value = useMemo(() => {
    const itemCount = cart.items.reduce((sum, it) => sum + it.qty, 0);
    const totalPaise = cart.items.reduce((sum, it) => sum + it.price * it.qty, 0);
    return {
      vendor: cart.vendor,
      items: cart.items,
      itemCount,
      totalPaise,
      maxItemQty: MAX_ITEM_QTY,
      addItem,
      replaceCartWithItem,
      updateQty,
      removeItem,
      clearCart,
    };
  }, [cart, addItem, replaceCartWithItem, updateQty, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside a CartProvider');
  }
  return ctx;
}
