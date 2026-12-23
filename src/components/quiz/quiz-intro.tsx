"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpenText, GraduationCap, Route, Sparkles, TimerReset } from "lucide-react";
import { cn } from "cn";
import { Tag } from "@/components/common/ui";
import { StartQuizButton } from "@/components/quiz/start-quiz-button";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { DIFFICULTY_LABEL, EXAM_DEFAULT_SECONDS } from "@/constants/config";
import type { QuizMode, QuizSummary } from "@/types";

const MODES = {
  adaptive: { icon: Route, title: "Adaptive", body: "Difficulty follows your answers, and missed concepts return." },
  practice: { icon: GraduationCap, title: "Practice", body: "Feedback and an explanation after each answer. Hints allowed." },
  exam: { icon: TimerReset, title: "Exam", body: "One clock for the whole quiz. No hints, and no feedback until the end." },
} as const;

export function QuizIntro({ quiz }: { quiz: QuizSummary }) {
  const modes: QuizMode[] = quiz.difficulty === "adaptive" ? ["adaptive"] : ["practice", "exam"];
  const [mode, setMode] = useState<QuizMode>(modes[0]);
  const [timed, setTimed] = useState(quiz.timeLimit !== null);
  const per = quiz.timeLimit ?? (mode === "exam" ? EXAM_DEFAULT_SECONDS : 30);
  return (
    <main className="mx-auto w-full max-w-2xl flex-1">
      <Button asChild variant="ghost" size="sm" className="-ml-3 text-muted-foreground"><Link href="/practice"><ArrowLeft aria-hidden="true" /> Practice Arena</Link></Button>
      <div className="panel-lit mt-6 p-6 sm:p-10">
        <div className="flex flex-wrap gap-2">
          {quiz.source === "ai" ? <Tag tone="signal" icon={Sparkles}>Written by Claude</Tag> : <Tag icon={BookOpenText}>Curated bank</Tag>}
          <Tag tone="brand">{DIFFICULTY_LABEL[quiz.difficulty]}</Tag>
        </div>
        <h1 className="display mt-5 text-4xl sm:text-5xl">{quiz.title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{quiz.length} questions on {quiz.concepts.slice(0, 4).join(", ")}.</p>

        <div role="radiogroup" aria-label="Mode" className="mt-8 grid gap-2.5">
          {modes.map((m) => {
            const { icon: Icon, title, body } = MODES[m];
            return (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
                className={cn("flex items-start gap-4 rounded-xl border p-4 text-left transition-colors", mode === m ? "border-brand bg-brand/14" : "border-line-strong hover:bg-white/[0.04]")}>
                <Icon className={cn("mt-0.5 size-5 shrink-0", mode === m ? "text-brand-text" : "text-muted-foreground")} aria-hidden="true" />
                <span><span className="font-medium">{title}</span><span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{body}</span></span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex min-h-11 items-center justify-between gap-4">
          {mode === "exam" ? (
            <p className="text-sm text-muted-foreground">Time limit: {Math.round((per * quiz.length) / 6) / 10} minutes for the whole exam.</p>
          ) : (
            <>
              <Label htmlFor="timed" className="text-sm leading-relaxed font-normal text-muted-foreground">Timer, {per} seconds per question</Label>
              <Switch id="timed" checked={timed} onCheckedChange={setTimed} />
            </>
          )}
        </div>
        <StartQuizButton size="lg" className="mt-6 w-full" quizId={quiz.id} mode={mode} timed={mode !== "exam" && timed}>
          {mode === "exam" ? "Start exam" : "Start"}
        </StartQuizButton>
      </div>
    </main>
  );
}
