import { createThrottle, type Throttle } from "@/lib/throttle";

// Download managers fetch a file in several pieces at once. That is fine, but
// the pieces of one download share one speed limit, and there can only be so many.
const MAX_PARALLEL = 4;

type Entry = { active: number; wait: Throttle };
const transfers = new Map<string, Entry>();

export type Transfer = { wait: Throttle; close: () => void };

export function openTransfer(key: string, limitKBps: number): Transfer | null {
  const entry = transfers.get(key) ?? { active: 0, wait: createThrottle(limitKBps * 1024) };
  if (entry.active >= MAX_PARALLEL) return null;
  entry.active += 1;
  transfers.set(key, entry);

  let open = true;
  return {
    wait: entry.wait,
    close() {
      if (!open) return;
      open = false;
      entry.active -= 1;
      if (entry.active === 0) transfers.delete(key);
    },
  };
}
