import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getGuestSessionId, setAuthToken } from '../services/api';
import type { CartData, Category, StoreSettings, User } from '../types';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  categories: Category[];
  settings: StoreSettings | null;
  integrations: {
    databaseMode: string;
    cloudinaryConfigured: boolean;
    smtpConfigured: boolean;
    paymentGatewayMode: string;
  } | null;
  cart: CartData;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  wishlistIds: string[];
  toasts: ToastMessage[];
  notify: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, phone: string, password: string) => Promise<User>;
  claimAdmin: (name: string, email: string, phone: string, password: string) => Promise<User>;
  logout: () => void;
  clearSession: () => void;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshStoreData: () => Promise<void>;
  addToCart: (productId: string, variantId: string | null, quantity?: number, openDrawer?: boolean) => Promise<void>;
  updateCartQty: (productId: string, variantId: string | null, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [integrations, setIntegrations] = useState<StoreContextValue['integrations']>(null);
  const [cart, setCart] = useState<CartData>({ items: [], itemCount: 0, subtotal: 0 });
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const normalizeCart = (data?: Partial<CartData> | null): CartData => ({
    items: Array.isArray(data?.items) ? data.items : [],
    itemCount: typeof data?.itemCount === 'number' ? data.itemCount : 0,
    subtotal: typeof data?.subtotal === 'number' ? data.subtotal : 0,
  });

  const refreshCart = useCallback(async () => {
    try {
      const data = await api.get<CartData>('/api/cart');
      setCart(normalizeCart(data));
    } catch {
      // Ignore transient cart errors
    }
  }, []);

  const refreshStoreData = useCallback(async () => {
    try {
      const [catRes, setRes] = await Promise.all([
        api.get<{ categories?: Category[] }>('/api/categories'),
        api.get<{ settings?: StoreSettings; integrations?: StoreContextValue['integrations'] }>('/api/settings'),
      ]);
      setCategories(Array.isArray(catRes?.categories) ? catRes.categories : []);
      setSettings(setRes?.settings ?? null);
      setIntegrations(setRes?.integrations ?? null);
    } catch {
      // Silent fallback
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get<{ user: User }>('/api/auth/me');
      setUser(res.user);
      setWishlistIds(Array.isArray(res.user?.wishlist) ? res.user.wishlist : []);
    } catch {
      setUser(null);
      setWishlistIds([]);
    }
  }, []);

  useEffect(() => {
    refreshStoreData();
    refreshCart();
  }, [refreshStoreData, refreshCart]);

  const handleAuthSuccess = async (token: string, loggedUser: User) => {
    setAuthToken(token);
    setUser(loggedUser);
    setWishlistIds(Array.isArray(loggedUser.wishlist) ? loggedUser.wishlist : []);
    try {
      const merged = await api.post<CartData>('/api/cart/merge', {
        guestSessionId: getGuestSessionId(),
      });
      setCart(normalizeCart(merged));
    } catch {
      await refreshCart();
    }
    return loggedUser;
  };

  const login = async (email: string, password: string) => {
    setAuthLoading(true);
    try {
      const res = await api.post<{ token: string; user: User }>('/api/auth/login', { email, password });
      return await handleAuthSuccess(res.token, res.user);
    } finally {
      setAuthLoading(false);
    }
  };

  const register = async (name: string, email: string, phone: string, password: string) => {
    setAuthLoading(true);
    try {
      const res = await api.post<{ token: string; user: User }>('/api/auth/register', {
        name,
        email,
        phone,
        password,
      });
      return await handleAuthSuccess(res.token, res.user);
    } finally {
      setAuthLoading(false);
    }
  };

  const claimAdmin = async (name: string, email: string, phone: string, password: string) => {
    setAuthLoading(true);
    try {
      const res = await api.post<{ token: string; user: User }>('/api/auth/claim-admin', {
        name,
        email,
        phone,
        password,
      });
      return await handleAuthSuccess(res.token, res.user);
    } finally {
      setAuthLoading(false);
    }
  };

  const clearSession = () => {
    setAuthToken(null);
    setUser(null);
    setWishlistIds([]);
    refreshCart();
  };

  const logout = () => {
    clearSession();
    notify('You have been signed out.', 'info');
  };

  const addToCart = async (productId: string, variantId: string | null, quantity = 1, openDrawer = true) => {
    const data = await api.post<CartData>('/api/cart/items', { productId, variantId, quantity });
    setCart(normalizeCart(data));
    notify('Added to your shopping bag', 'success');
    if (openDrawer) setCartDrawerOpen(true);
  };

  const updateCartQty = async (productId: string, variantId: string | null, quantity: number) => {
    const data = await api.patch<CartData>('/api/cart/items', { productId, variantId, quantity });
    setCart(normalizeCart(data));
  };

  const clearCart = async () => {
    const data = await api.delete<CartData>('/api/cart/items');
    setCart(normalizeCart(data));
  };

  const toggleWishlist = async (productId: string) => {
    if (!user) {
      notify('Please sign in to save items to your wishlist', 'info');
      return;
    }
    const res = await api.post<{ wishlist?: string[]; added: boolean }>('/api/wishlist/toggle', { productId });
    setWishlistIds(Array.isArray(res?.wishlist) ? res.wishlist : []);
    notify(res.added ? 'Saved to wishlist' : 'Removed from wishlist', 'success');
  };

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        categories,
        settings,
        integrations,
        cart,
        cartDrawerOpen,
        setCartDrawerOpen,
        wishlistIds,
        toasts,
        notify,
        dismissToast,
        login,
        register,
        claimAdmin,
        logout,
        clearSession,
        refreshUser,
        refreshCart,
        refreshStoreData,
        addToCart,
        updateCartQty,
        clearCart,
        toggleWishlist,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
