import Link from "next/link";
import { cn } from "cn";

/** Tabs that are links, so each view has its own address and works with the back button. */
export function LinkTabs({ label, items, active }: { label: string; items: { id: string; label: string; href: string }[]; active: string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map((t) => (
        <Link key={t.id} href={t.href} scroll={false} aria-current={t.id === active ? "page" : undefined}
          className={cn("flex h-10 items-center rounded-lg border px-4 text-sm transition-colors", t.id === active ? "border-brand bg-brand/18 font-medium" : "border-line-strong bg-white/[0.02] text-muted-foreground hover:text-foreground")}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
