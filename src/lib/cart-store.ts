import { useEffect, useState, useSyncExternalStore } from "react";
import type { Product, Topping } from "@/data/menu";

export type CartItem = {
  lineId: string;
  productId: string;
  name: string;
  image: string;
  basePrice: number;
  quantity: number;
  removedIngredients: string[];
  toppings: Topping[];
  notes: string;
};

const STORAGE_KEY = "tres-braseros-cart-v1";
const EMPTY_CART: CartItem[] = [];

let state: CartItem[] = [];
const listeners = new Set<() => void>();

const load = () => {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) state = JSON.parse(raw);
  } catch {}
};

const persist = () => {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
};

let loaded = false;
const ensureLoaded = () => {
  if (!loaded && typeof window !== "undefined") {
    load();
    loaded = true;
  }
};

const subscribe = (l: () => void) => {
  ensureLoaded();
  listeners.add(l);
  return () => listeners.delete(l);
};
const getSnapshot = () => state;
const getServerSnapshot = () => EMPTY_CART;

export const cartStore = {
  add(item: Omit<CartItem, "lineId">) {
    ensureLoaded();
    state = [...state, { ...item, lineId: crypto.randomUUID() }];
    persist();
  },
  remove(lineId: string) {
    state = state.filter((i) => i.lineId !== lineId);
    persist();
  },
  updateQty(lineId: string, qty: number) {
    state = state.map((i) => (i.lineId === lineId ? { ...i, quantity: Math.max(1, qty) } : i));
    persist();
  },
  clear() {
    state = [];
    persist();
  },
};

export const calcLinePrice = (item: CartItem) => {
  const toppings = item.toppings.reduce((s, t) => s + t.price, 0);
  return (item.basePrice + toppings) * item.quantity;
};

export const useCart = () => {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const total = items.reduce((s, i) => s + calcLinePrice(i), 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  return { items, total, count };
};

// SSR-safe mounted hook
export const useMounted = () => {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
};

export type { Product };
