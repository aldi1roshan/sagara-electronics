"use client";

import { useSyncExternalStore } from "react";
import { clampQuantity, MAX_ITEMS } from "./limits";

/** The visitor's inquiry list. Only ids and quantities are kept; names and prices always come from the server. */
export type InquiryItem = { productId: string; quantity: number };
const KEY = "sagara.inquiry.v1";
const EMPTY: InquiryItem[] = [];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function parseItems(raw: string | null): InquiryItem[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(value)) return EMPTY;
    const seen = new Set<string>();
    return value.flatMap((x: Partial<InquiryItem> | null) => {
      if (typeof x?.productId !== "string" || !UUID.test(x.productId) || seen.has(x.productId)) return [];
      seen.add(x.productId);
      return [{ productId: x.productId, quantity: clampQuantity(Number(x.quantity)) }];
    }).slice(0, MAX_ITEMS);
  } catch {
    return EMPTY;
  }
}

let snapshot: { raw: string | null; items: InquiryItem[] } = { raw: null, items: EMPTY };
const listeners = new Set<() => void>();

function read(): InquiryItem[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { return snapshot.items; }
  if (raw !== snapshot.raw) snapshot = { raw, items: parseItems(raw) };
  return snapshot.items;
}
function write(items: InquiryItem[]) {
  const raw = JSON.stringify(items);
  try { localStorage.setItem(KEY, raw); snapshot = { raw, items }; }
  catch { snapshot = { raw: snapshot.raw, items }; } // storage blocked: keep the list for this visit
  listeners.forEach((notify) => notify());
}
function subscribe(notify: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) notify(); };
  listeners.add(notify);
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(notify); window.removeEventListener("storage", onStorage); };
}

export const inquiryStore = {
  read,
  /** Adds to an existing quantity. Returns false when the list is full. */
  add(productId: string, quantity = 1) {
    const items = read(), existing = items.find((i) => i.productId === productId);
    if (!existing && items.length >= MAX_ITEMS) return false;
    write(existing
      ? items.map((i) => (i === existing ? { ...i, quantity: clampQuantity(i.quantity + quantity) } : i))
      : [...items, { productId, quantity: clampQuantity(quantity) }]);
    return true;
  },
  setQuantity: (productId: string, quantity: number) =>
    write(read().map((i) => (i.productId === productId ? { ...i, quantity: clampQuantity(quantity) } : i))),
  remove: (...ids: string[]) => write(read().filter((i) => !ids.includes(i.productId))),
  clear: () => write([]),
};

export const useInquiryItems = () => useSyncExternalStore(subscribe, read, () => EMPTY);
/** False while server-rendering and hydrating, when the stored list is not known yet. */
export const useHydrated = () => useSyncExternalStore(() => () => {}, () => true, () => false);
