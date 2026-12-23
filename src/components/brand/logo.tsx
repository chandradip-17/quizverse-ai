import { cn } from "cn";

/** The difficulty trace, reduced to three steps. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--brand-fill)" />
      <path d="M6 23.5h6.5v-7H19v-7h3.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24.4" cy="9.5" r="3" fill="var(--signal)" />
    </svg>
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className={cn("text-[1.05rem] font-semibold tracking-[-0.02em]", compact && "sr-only")}>
        QuizVerse <span className="text-brand-text">AI</span>
      </span>
    </span>
  );
}
