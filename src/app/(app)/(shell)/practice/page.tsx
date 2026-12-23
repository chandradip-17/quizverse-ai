import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark, Play, WandSparkles } from "lucide-react";
import { PageHeader, SectionTitle, Tag } from "@/components/common/ui";
import { TopicBrowser } from "@/components/quiz/topic-browser";
import { StartQuizButton } from "@/components/quiz/start-quiz-button";
import { Button } from "@/components/ui/button";
import { DIFFICULTY_LABEL } from "@/constants/config";
import { TOPICS } from "@/constants/topics";
import { requireUserPage } from "@/lib/auth/session";
import { MODE_LABEL } from "@/lib/format";
import { getPractice } from "@/services/learners";

export const metadata: Metadata = { title: "Practice Arena" };

// Averages use the rounded scores shown on screen, so they match Learning Analytics.
const rounded = (n: number | undefined) => (n === undefined ? null : Math.round(n));

export default async function PracticePage() {
  const user = await requireUserPage();
  const { mastery, unfinished, saved } = await getPractice(user);
  const topics = TOPICS.map((t) => ({
    ...t,
    concepts: t.concepts.map((concept) => ({
      concept,
      score: rounded(mastery.find((m) => m.topic === t.topic && m.concept === concept)?.score),
    })),
  })).sort((a, b) => Number(user.preferredTopics.includes(b.topic)) - Number(user.preferredTopics.includes(a.topic)));

  return (
    <>
      <PageHeader title="Practice Arena" actions={<Button asChild variant="outline"><Link href="/generate"><WandSparkles aria-hidden="true" /> Custom quiz</Link></Button>}>
        Choose a topic, or go straight to one concept. Adaptive practice starts at the level your results support.
      </PageHeader>

      {unfinished.length > 0 && (
        <section className="mb-10">
          <SectionTitle>Continue where you stopped</SectionTitle>
          <ul className="grid gap-3 md:grid-cols-2">
            {unfinished.map((s) => (
              <li key={s.id} className="panel flex items-center gap-4 p-4 pl-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{s.title}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{MODE_LABEL[s.mode]}, {s.answered} of {s.length} answered</p>
                </div>
                <Button asChild size="sm"><Link href={`/quiz/${s.quizId}?session=${s.id}`}><Play aria-hidden="true" /> Resume</Link></Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <TopicBrowser topics={topics} />

      {saved.length > 0 && (
        <section className="mt-12">
          <SectionTitle>Saved quizzes</SectionTitle>
          <ul className="grid gap-3 md:grid-cols-2">
            {saved.map((q) => (
              <li key={q.id} className="panel flex items-center gap-4 p-4 pl-5">
                <Bookmark className="size-5 shrink-0 text-brand-text" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <Link href={`/quiz/${q.id}`} className="block truncate font-medium hover:underline">{q.title}</Link>
                  <p className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">{q.length} questions, {DIFFICULTY_LABEL[q.difficulty]}{q.source === "ai" && <Tag tone="signal">AI</Tag>}</p>
                </div>
                <StartQuizButton size="sm" variant="outline" quizId={q.id} mode={q.difficulty === "adaptive" ? "adaptive" : "practice"} timed={q.timeLimit !== null}>Start</StartQuizButton>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
