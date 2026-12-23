import type { LucideIcon } from "lucide-react";
import { cn } from "cn";
import { ADAPTIVE } from "@/constants/config";
import { Label } from "@/components/ui/label";

/** Small building blocks shared by every screen. */

export function PageHeader({ title, children, actions }: { title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="display text-3xl sm:text-4xl">{title}</h1>
        {children && <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted-foreground">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function SectionTitle({ children, hint, action, className }: { children: React.ReactNode; hint?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-tight">{children}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action, className }: { icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-start gap-3 py-6", className)}>
      <span className="grid size-11 place-items-center rounded-xl bg-elevated text-brand-text">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div>
        <p className="font-medium">{title}</p>
        {children && <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">{children}</p>}
      </div>
      {action}
    </div>
  );
}

const TONE = {
  neutral: "bg-elevated text-muted-foreground",
  brand: "bg-brand/15 text-brand-text",
  signal: "bg-signal/12 text-signal",
  rival: "bg-rival/12 text-rival",
  success: "bg-success/12 text-success-text",
  warn: "bg-warn/12 text-warn",
  danger: "bg-danger/12 text-danger",
} as const;
export type Tone = keyof typeof TONE;

export function Tag({ tone = "neutral", icon: Icon, children, className }: { tone?: Tone; icon?: LucideIcon; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap", TONE[tone], className)}>
      {Icon && <Icon className="size-3.5" aria-hidden="true" />}
      {children}
    </span>
  );
}

/** A horizontal meter. Scaled with a transform so changes stay cheap to animate. */
export function Meter({ value, max = 100, tone = "var(--brand)", label, className }: { value: number; max?: number; tone?: string; label: string; className?: string }) {
  const part = Math.max(0, Math.min(1, value / max));
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cn("h-2 overflow-hidden rounded-full bg-elevated", className)}
    >
      <div className="h-full origin-left rounded-full transition-transform duration-700 ease-(--ease-out-quint)" style={{ background: tone, transform: `scaleX(${part})` }} />
    </div>
  );
}

/** Judged on the rounded score, so the colour always agrees with the number beside it. */
export const masteryTone = (raw: number) => {
  const score = Math.round(raw);
  return score < ADAPTIVE.weakBelow ? "var(--danger)" : score < ADAPTIVE.strongAt ? "var(--warn)" : "var(--success)";
};

export function MasteryBar({ concept, topic, score, note }: { concept: string; topic?: string; score: number; note?: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate">
          <span className="font-medium">{concept}</span>
          {topic && <span className="ml-2 text-muted-foreground">{topic}</span>}
        </span>
        <span className="num shrink-0">{score}</span>
      </div>
      <Meter value={score} tone={masteryTone(score)} label={`${concept} mastery`} />
      {note && <p className="mt-1.5 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

export function Field({ label, htmlFor, hint, error, children }: { label: string; htmlFor?: string; hint?: React.ReactNode; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="text-sm font-medium">{label}</Label>
      {children}
      {error ? (
        <p id={htmlFor && `${htmlFor}-error`} role="alert" className="text-sm text-danger">{error}</p>
      ) : (
        hint && <p className="text-sm text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

export function Notice({ tone = "neutral", icon: Icon, children, className }: { tone?: Tone; icon: LucideIcon; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex gap-3 rounded-xl border border-line bg-white/[0.02] p-4 text-sm leading-relaxed", className)}>
      <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", TONE[tone])}>
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 self-center text-muted-foreground [&_strong]:font-medium [&_strong]:text-foreground">{children}</div>
    </div>
  );
}
