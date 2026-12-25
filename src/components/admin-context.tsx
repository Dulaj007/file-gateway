"use client";

import { createContext, useCallback, useContext, type ReactNode } from "react";
import { loadPage } from "@/lib/leave";

type AdminContext = { secret: string; csrfToken: string };
const Context = createContext<AdminContext | null>(null);

export function AdminProvider({ children, ...value }: AdminContext & { children: ReactNode }) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

function useAdminContext(): AdminContext {
  const value = useContext(Context);
  if (!value) throw new Error("Only available inside of the dashboard.");
  return value;
}

export const useAdminPath = () => `/${useAdminContext().secret}`;

export type ApiAnswer<T> =
  { ok: true; data: T } | { ok: false; error: string; fields: Record<string, string> };

// Calls the admin API. Never throws: a lost connection and an answer that says no
// both come back as an error that can be shown.
export function useAdminApi() {
  const { secret, csrfToken } = useAdminContext();
  return useCallback(
    async <T = unknown,>(
      path: string,
      { method = "GET", body }: { method?: string; body?: unknown } = {}
    ): Promise<ApiAnswer<T>> => {
      const response = await fetch(`/${secret}/api${path}`, {
        method,
        headers: { "Content-Type": "application/json", "x-csrf-token": csrfToken },
        body: body === undefined ? undefined : JSON.stringify(body),
      }).catch(() => null);
      if (!response) return { ok: false, error: "No connection to the server.", fields: {} };

      const data = await response.json().catch(() => ({}));
      if (response.ok) return { ok: true, data };
      if (response.status === 401) loadPage(`/${secret}/login`);
      return {
        ok: false,
        error: data.error ?? "That did not work. Please try again.",
        fields: data.fields ?? {},
      };
    },
    [secret, csrfToken]
  );
}
