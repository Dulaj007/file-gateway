import { useSyncExternalStore } from "react";

// The files handed in from this browser, with the keys to delete them again. They
// are kept here and nowhere else: the server only knows a hash of each key.
export type MyUpload = {
  slug: string;
  name: string;
  sizeBytes: number;
  displayLink: string;
  expiresAt: string | null;
  deleteKey: string;
};

const KEY = "my-uploads";
const MAX_ENTRIES = 50;
const EMPTY: MyUpload[] = [];

const listeners = new Set<() => void>();
let snapshot: { raw: string | null; list: MyUpload[] } = { raw: null, list: EMPTY };

function read(): MyUpload[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage can be switched off. The list then lives as long as the page.
    return snapshot.list;
  }
  if (raw !== snapshot.raw) {
    try {
      const list: MyUpload[] = JSON.parse(raw ?? "[]");
      const now = Date.now();
      snapshot = {
        raw,
        list: list.filter(({ expiresAt }) => !expiresAt || Date.parse(expiresAt) > now),
      };
    } catch {
      snapshot = { raw, list: EMPTY };
    }
  }
  return snapshot.list;
}

function write(list: MyUpload[]) {
  const raw = JSON.stringify(list.slice(0, MAX_ENTRIES));
  snapshot = { raw, list };
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    // See above.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // another tab
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const rememberUpload = (upload: MyUpload) => write([upload, ...read()]);
export const forgetUpload = (slug: string) => write(read().filter((item) => item.slug !== slug));

export function useMyUploads(): MyUpload[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
