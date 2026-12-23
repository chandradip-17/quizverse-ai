import Link from "next/link";
import { ChevronRight, History } from "lucide-react";
import { EmptyState, Tag } from "@/components/common/ui";
import { Button } from "@/components/ui/button";
import type { SessionSummary } from "@/lib/analytics/analytics";
import { MODE_LABEL, shortDate } from "@/lib/format";

export function SessionList({ items }: { items: SessionSummary[] }) {
  if (items.length === 0) {
    return (
      <EmptyState icon={History} title="No quizzes yet" action={<Button asChild size="sm"><Link href="/generate">Create your first quiz</Link></Button>}>
        Finished quizzes and their reports are listed here.
      </EmptyState>
    );
  }
  return (
    <ul className="-mx-3">
      {items.map((s) => {
        const active = s.status === "active";
        return (
          <li key={s.id}>
            <Link
              href={active ? `/quiz/${s.quizId}?session=${s.id}` : `/results/${s.id}`}
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 rounded-xl px-3 py-3 transition-colors hover:bg-white/[0.035] sm:grid-cols-[minmax(0,1fr)_6rem_5rem_5rem_auto]"
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="truncate font-medium">{s.title}</span>
                  {s.isSample && <Tag>Sample</Tag>}
                </span>
                <span className="mt-0.5 block truncate text-sm text-muted-foreground sm:hidden">{shortDate(s.startedAt)}, {MODE_LABEL[s.mode]}</span>
              </span>
              <span className="hidden text-sm text-muted-foreground sm:block">{MODE_LABEL[s.mode]}</span>
              <span className="hidden text-sm text-muted-foreground sm:block">{shortDate(s.startedAt)}</span>
              <span className="text-right text-sm">
                {active ? <span className="text-signal">Resume</span> : <><span className="num">{s.correct}</span><span className="num text-muted-foreground"> / {s.length}</span></>}
              </span>
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
