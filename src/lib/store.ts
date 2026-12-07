"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Tiny localStorage-backed store shared across components.
 * All learner data (documents, quiz history, flashcard progress, plans) stays in the browser.
 */
const PREFIX = "studybridge:";
const listeners = new Map<string, Set<() => void>>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PREFIX + key);
  } catch {
    return fallback;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw != null) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      value = fallback;
    }
  }
  cache.set(key, { raw, value });
  return value;
}

export class StorageFullError extends Error {}

export function writeStore<T>(key: string, value: T) {
  const raw = JSON.stringify(value);
  try {
    window.localStorage.setItem(PREFIX + key, raw);
  } catch {
    throw new StorageFullError(
      "Your browser storage is full. Remove a document or clear old data and try again.",
    );
  }
  cache.set(key, { raw, value });
  listeners.get(key)?.forEach((l) => l());
}

function subscribe(key: string, cb: () => void) {
  let set = listeners.get(key);
  if (!set) listeners.set(key, (set = new Set()));
  set.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === PREFIX + key) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    set!.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

const serverSnapshots = new Map<string, unknown>();

export function useStore<T>(key: string, fallback: T): [T, (next: T | ((prev: T) => T)) => void] {
  if (!serverSnapshots.has(key)) serverSnapshots.set(key, fallback);
  const value = useSyncExternalStore(
    useCallback((cb) => subscribe(key, cb), [key]),
    () => read(key, serverSnapshots.get(key) as T),
    () => serverSnapshots.get(key) as T,
  );
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(key, serverSnapshots.get(key) as T);
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      writeStore(key, v);
    },
    [key],
  );
  return [value, set];
}

export function uid(prefix = "") {
  return prefix + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function clearAllData() {
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (k && k.startsWith(PREFIX)) keys.push(k);
  }
  keys.forEach((k) => window.localStorage.removeItem(k));
  cache.clear();
  listeners.forEach((set) => set.forEach((l) => l()));
}

/** Timestamp helper for event handlers (kept out of render paths). */
export function now() {
  return Date.now();
}

function localISO(d: Date) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
const noopSubscribe = () => () => {};
/**
 * Today's local date (YYYY-MM-DD) plus an offset in days. Returns "" during server prerender
 * so the static shell never bakes in a build-time date.
 */
export function useLocalDate(offsetDays = 0) {
  return useSyncExternalStore(
    noopSubscribe,
    () => localISO(new Date(new Date().setHours(12, 0, 0, 0) + offsetDays * 86_400_000)),
    () => "",
  );
}
