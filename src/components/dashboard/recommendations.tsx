import { CalendarClock, Compass, TrendingDown, TrendingUp, Wrench } from "lucide-react";
import { StartQuizButton } from "@/components/quiz/start-quiz-button";
import type { Recommendation } from "@/lib/analytics/analytics";

const ICON = { weak: Wrench, slipping: TrendingDown, stale: CalendarClock, stretch: TrendingUp, explore: Compass };

export function RecommendationList({ items }: { items: Recommendation[] }) {
  return (
    <ul className="-my-1 divide-y divide-line">
      {items.map((r) => {
        const Icon = ICON[r.kind];
        return (
          <li key={r.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4 sm:flex-nowrap">
            <Icon className="hidden size-5 shrink-0 self-start text-signal sm:mt-0.5 sm:block" strokeWidth={1.8} aria-hidden="true" />
            <div className="min-w-0 flex-1 basis-full sm:basis-auto">
              <p className="font-medium">{r.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{r.reason}</p>
            </div>
            <StartQuizButton size="sm" variant="outline" focus={{ topic: r.topic, concept: r.concept }} aria-label={`Practice: ${r.title}`}>Practice</StartQuizButton>
          </li>
        );
      })}
    </ul>
  );
}
