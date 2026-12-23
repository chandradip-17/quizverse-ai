"use client";

import { useState } from "react";
import { cn } from "cn";
import { Meter, masteryTone } from "@/components/common/ui";
import { Segmented } from "@/components/common/segmented";
import { StartQuizButton } from "@/components/quiz/start-quiz-button";
import { DIFFICULTY_LABEL } from "@/constants/config";
import type { QuizDifficulty } from "@/types";

interface Topic {
  slug: string; topic: string; category: string; blurb: string;
  concepts: { concept: string; score: number | null }[];
}

export function TopicBrowser({ topics }: { topics: Topic[] }) {
  const [slug, setSlug] = useState(topics[0].slug);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("adaptive");
  const [concept, setConcept] = useState<string | null>(null);
  const t = topics.find((x) => x.slug === slug)!;
  const average = (x: Topic) => {
    const s = x.concepts.flatMap((c) => (c.score === null ? [] : [c.score]));
    return s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length) : null;
  };
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <ul className="panel overflow-hidden p-2" aria-label="Topics">
        {topics.map((x) => {
          const avg = average(x);
          return (
            <li key={x.slug}>
              <button
                type="button"
                aria-pressed={x.slug === slug}
                onClick={() => {
                  setSlug(x.slug);
                  setConcept(null);
                  if (window.innerWidth < 1024) document.getElementById("setup")?.scrollIntoView({ block: "start" });
                }}
                className={cn("flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left transition-colors", x.slug === slug ? "bg-brand/16" : "hover:bg-white/[0.035]")}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{x.topic}</span>
                  <span className="block truncate text-sm text-muted-foreground">{x.blurb}</span>
                </span>
                <span className="shrink-0 text-right text-sm">
                  {avg === null ? <span className="text-muted-foreground">New</span> : <><span className="num text-base">{avg}</span><span className="block text-xs text-muted-foreground">mastery</span></>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <section id="setup" className="panel-lit scroll-mt-20 p-6 sm:p-8 lg:sticky lg:top-24" aria-label={`Practice ${t.topic}`}>
        <h2 className="display text-3xl">{t.topic}</h2>
        <p className="mt-2 text-muted-foreground">{t.blurb}.</p>

        <h3 className="mt-7 text-sm font-medium">Focus</h3>
        <p className="mt-1 text-sm text-muted-foreground">Choose a concept, or leave it open to cover all four.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {t.concepts.map((c) => (
            <button
              key={c.concept}
              type="button"
              aria-pressed={concept === c.concept}
              onClick={() => setConcept(concept === c.concept ? null : c.concept)}
              className={cn("rounded-xl border p-3.5 text-left transition-colors", concept === c.concept ? "border-brand bg-brand/14" : "border-line-strong bg-white/[0.02] hover:bg-white/[0.05]")}
            >
              <span className="flex justify-between gap-2 text-sm">
                <span className="font-medium">{c.concept}</span>
                <span className="num text-muted-foreground">{c.score === null ? "–" : Math.round(c.score)}</span>
              </span>
              <Meter value={c.score ?? 0} tone={masteryTone(c.score ?? 0)} label={`${c.concept} mastery`} className="mt-2.5 h-1.5" />
            </button>
          ))}
        </div>

        <h3 className="mt-7 mb-3 text-sm font-medium">Difficulty</h3>
        <Segmented label="Difficulty" value={difficulty} onChange={setDifficulty}
          options={(["adaptive", "beginner", "intermediate", "advanced", "expert"] as const).map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] }))} />

        <StartQuizButton size="lg" className="mt-8 w-full" focus={{ topic: t.topic, concept, difficulty }}>
          Practice {concept ?? t.topic}
        </StartQuizButton>
      </section>
    </div>
  );
}
