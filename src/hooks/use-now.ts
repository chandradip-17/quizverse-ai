"use client";

import { useCallback, useSyncExternalStore } from "react";

/** A ticking clock, rounded down to `stepMs`. Null while rendering on the server. */
export function useNow(stepMs = 250, active = true): number | null {
  const subscribe = useCallback(
    (tick: () => void) => {
      if (!active) return () => {};
      const id = setInterval(tick, stepMs);
      return () => clearInterval(id);
    },
    [stepMs, active],
  );
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / stepMs) * stepMs,
    () => null,
  );
}
