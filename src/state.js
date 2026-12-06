import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { api, setToken, setUnauthorizedHandler } from './api';
import { store } from './storage';
import { dayLabel } from './format';
import { googleSignOut } from './google';

/* ---------------- Auth ---------------- */

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [token, setTok] = useState(null);
  const [customer, setCustomer] = useState(null);

  const logout = useCallback(async (callServer = true) => {
    if (callServer) { try { await api.logout(); } catch { /* already gone */ } }
    googleSignOut();
    setToken(null);
    setTok(null);
    setCustomer(null);
    await store.set('token', null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => logout(false));
    (async () => {
      const saved = await store.get('token');
      if (saved) {
        setToken(saved);
        setTok(saved);
        try { setCustomer(await api.me()); } catch { /* offline: keep token, retry later */ }
      }
      setReady(true);
    })();
  }, [logout]);

  const login = useCallback(async (newToken, who) => {
    setToken(newToken);
    setTok(newToken);
    setCustomer(who);
    await store.set('token', newToken);
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return null;
    const me = await api.me();
    setCustomer(me);
    return me;
  }, [token]);

  const value = useMemo(() => ({ ready, token, customer, isGuest: !token, login, logout, refresh, setCustomer }),
    [ready, token, customer, login, logout, refresh]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);

/* ---------------- Place: where we deliver and which kitchen serves it ---------------- */

const PlaceCtx = createContext(null);

export function PlaceProvider({ children }) {
  // { label, text, lat, lng, addressId|null, branch: {id, name}, browseOnly?: bool }
  const [place, setPlaceState] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => { store.get('place').then((p) => { setPlaceState(p); setLoaded(true); }); }, []);

  const setPlace = useCallback((p) => { setPlaceState(p); store.set('place', p); }, []);

  const value = useMemo(() => ({ place, setPlace, loaded }), [place, setPlace, loaded]);
  return <PlaceCtx.Provider value={value}>{children}</PlaceCtx.Provider>;
}

export const usePlace = () => useContext(PlaceCtx);

/* ---------------- Favourites (saved on this phone) ---------------- */

const FavCtx = createContext({ favs: new Set(), toggleFav: () => {} });

export function FavProvider({ children }) {
  const [favs, setFavs] = useState(new Set());
  useEffect(() => { store.get('favs', []).then((f) => setFavs(new Set(f || []))); }, []);
  const toggleFav = useCallback((dishId) => setFavs((s) => {
    const n = new Set(s);
    if (n.has(dishId)) n.delete(dishId); else n.add(dishId);
    store.set('favs', [...n]);
    return n;
  }), []);
  const value = useMemo(() => ({ favs, toggleFav }), [favs, toggleFav]);
  return <FavCtx.Provider value={value}>{children}</FavCtx.Provider>;
}

export const useFavs = () => useContext(FavCtx);

/* ---------------- Basket: one meal, one day, one kitchen ---------------- */

const BasketCtx = createContext(null);
const EMPTY = { branchId: null, mealId: null, mealName: null, mealSlug: null, date: null, items: {} };

export function BasketProvider({ children }) {
  const [basket, setBasket] = useState(EMPTY);

  useEffect(() => { store.get('basket', EMPTY).then((b) => setBasket(b || EMPTY)); }, []);

  const save = useCallback((b) => { setBasket(b); store.set('basket', b); }, []);
  const clear = useCallback(() => save(EMPTY), [save]);

  const sameMeal = (b, ctx) => b.branchId === ctx.branchId && b.mealId === ctx.mealId && b.date === ctx.date;

  /**
   * ctx: { branchId, mealId, mealName, mealSlug, date }
   * item: { menuItemId, name, price, slug, foodType, portionsLeft }
   */
  const setQty = useCallback((ctx, item, qty) => {
    const apply = (start) => {
      const items = { ...start.items };
      const capped = Math.max(0, Math.min(qty, item.portionsLeft ?? 99, 20));
      if (capped === 0) delete items[item.menuItemId];
      else items[item.menuItemId] = { ...item, qty: capped };
      save({ ...start, ...ctx, items });
    };

    const hasItems = Object.keys(basket.items).length > 0;
    if (hasItems && !sameMeal(basket, ctx)) {
      Alert.alert(
        'Start a new basket?',
        `Your basket has ${basket.mealName} for ${dayLabel(basket.date)}. One basket holds one meal, so adding this will empty it.`,
        [
          { text: 'Keep my basket', style: 'cancel' },
          { text: 'Start new basket', style: 'destructive', onPress: () => apply({ ...EMPTY }) },
        ],
      );
      return;
    }
    apply(basket);
  }, [basket, save]);

  const lines = Object.values(basket.items);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const qtyOf = (ctx, menuItemId) => (sameMeal(basket, ctx) ? basket.items[menuItemId]?.qty || 0 : 0);

  const value = { basket, lines, count, subtotal, setQty, qtyOf, clear };
  return <BasketCtx.Provider value={value}>{children}</BasketCtx.Provider>;
}

export const useBasket = () => useContext(BasketCtx);
