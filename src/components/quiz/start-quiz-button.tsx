"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { bankTopicOf } from "@/constants/topics";
import { api, messageOf } from "@/lib/client-api";
import type { QuizDifficulty, QuizMode, QuizSummary } from "@/types";
import type { SessionView } from "@/services/sessions";

type Target =
  | { daily: true }
  | { quizId: string; mode: QuizMode; timed?: boolean }
  /** Build a short adaptive quiz around a topic, optionally centred on one concept. */
  | { focus: { topic: string; concept?: string | null; difficulty?: QuizDifficulty } };

async function resolve(t: Target): Promise<{ quizId: string; mode: QuizMode; timed: boolean; notice: string | null }> {
  if ("daily" in t) return { quizId: (await api<QuizSummary>("/quizzes/daily", {})).id, mode: "adaptive", timed: false, notice: null };
  if ("quizId" in t) return { quizId: t.quizId, mode: t.mode, timed: t.timed ?? false, notice: null };
  const { topic, concept, difficulty = "adaptive" } = t.focus;
  const bank = bankTopicOf(topic);
  const made = await api<{ quiz: QuizSummary; notice: string | null }>("/quizzes/generate", {
    topic,
    category: bank?.category ?? "Custom Topic",
    difficulty,
    count: 10,
    format: "multiple_choice",
    language: "English",
    timeLimit: 0,
    focusConcept: concept ?? null,
    // Curated topics start instantly; anything else needs live AI.
    preferBank: !!bank,
  });
  return { quizId: made.quiz.id, mode: difficulty === "adaptive" ? "adaptive" : "practice", timed: false, notice: made.notice };
}

/** Every "start" button in the product: makes the quiz if needed, opens a session, goes to the player. */
export function StartQuizButton({ children, disabled, ...rest }: Target & Omit<React.ComponentProps<typeof Button>, "onClick" | "asChild">) {
  const { daily, quizId, mode, timed, focus, ...button } = rest as Record<string, unknown>;
  const target = (daily ? { daily: true } : quizId ? { quizId, mode, timed } : { focus }) as Target;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();
  const loading = busy || pending;
  return (
    <Button
      {...button}
      disabled={disabled || loading}
      onClick={async () => {
        setBusy(true);
        try {
          const q = await resolve(target);
          const s = await api<SessionView>("/sessions", { quizId: q.quizId, mode: q.mode, timed: q.timed });
          if (q.notice) toast.info(q.notice);
          start(() => router.push(`/quiz/${q.quizId}?session=${s.id}`));
        } catch (e) {
          toast.error(messageOf(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      {loading && <LoaderCircle className="animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}
