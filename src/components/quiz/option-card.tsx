"use client";

import { Check, X } from "lucide-react";
import { cn } from "cn";

export type OptionState = "idle" | "selected" | "right" | "wrong" | "faded";

/** One answer. Right and wrong always carry an icon and a word, never colour alone. */
export function OptionCard({ index, text, state, disabled, onSelect, hint, tone = "brand" }: {
  index: number; text: string; state: OptionState; disabled: boolean; onSelect: () => void; hint?: string; tone?: "brand" | "rival";
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={state === "selected"}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "group flex min-h-[4.25rem] w-full items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition-[background-color,border-color,opacity,transform] duration-150 sm:px-5",
        state === "idle" && "border-line-strong bg-white/[0.025]",
        state === "idle" && !disabled && "hover:border-foreground/40 hover:bg-white/[0.055] active:scale-[0.99]",
        state === "selected" && (tone === "brand" ? "border-brand bg-brand/18" : "border-rival bg-rival/14"),
        state === "right" && "border-success bg-success/14",
        state === "wrong" && "border-danger bg-danger/12",
        state === "faded" && "border-line bg-transparent opacity-50",
      )}
    >
      <span className={cn(
        "num grid size-9 shrink-0 place-items-center rounded-lg text-sm transition-colors",
        state === "selected" ? (tone === "brand" ? "bg-brand-fill text-white" : "bg-rival text-background") : state === "right" ? "bg-success text-background" : state === "wrong" ? "bg-danger text-background" : "bg-elevated text-muted-foreground",
      )}>
        {state === "right" ? <Check className="size-5" strokeWidth={2.6} aria-hidden="true" /> : state === "wrong" ? <X className="size-5" strokeWidth={2.6} aria-hidden="true" /> : index + 1}
      </span>
      <span className="min-w-0 flex-1 leading-snug break-words sm:text-lg">{text}</span>
      {(state === "right" || state === "wrong") && (
        <span className={cn("shrink-0 text-sm font-medium", state === "right" ? "text-success-text" : "text-danger")}>{hint ?? (state === "right" ? "Correct" : "Your answer")}</span>
      )}
    </button>
  );
}
