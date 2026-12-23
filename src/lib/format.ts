import type { QuizMode } from "@/types";

export const MODE_LABEL: Record<QuizMode, string> = { practice: "Practice", exam: "Exam", adaptive: "Adaptive" };
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
export function duration(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}
export function clock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
/** Fixed locale and zone so server and browser render the same text. */
export const shortDate = (ms: number | string) =>
  new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
