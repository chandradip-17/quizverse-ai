import "server-only";
import { EventEmitter } from "node:events";

/**
 * Local stand-in for Supabase Realtime when the app runs as one process.
 * Carries the same payload: a room code and a version, never game data.
 */
const g = globalThis as unknown as { __qvBus?: EventEmitter };
const bus = (g.__qvBus ??= new EventEmitter().setMaxListeners(0));

export const publishLocal = (code: string, version: number) => bus.emit(code, version);
export function subscribeLocal(code: string, fn: (version: number) => void) {
  bus.on(code, fn);
  return () => void bus.off(code, fn);
}
