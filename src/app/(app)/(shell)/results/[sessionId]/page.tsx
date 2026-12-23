import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Award, ChevronDown, RotateCcw } from "lucide-react";
import { Trace, TraceKey } from "@/components/brand/trace";
import { Meter, SectionTitle, Tag, masteryTone } from "@/components/common/ui";
import { RecommendationList } from "@/components/dashboard/recommendations";
import { StartQuizButton } from "@/components/quiz/start-quiz-button";
import { TutorButton } from "@/components/tutor/tutor-button";
import { Button } from "@/components/ui/button";
import { DIFFICULTY_LABEL } from "@/constants/config";
import { requireUserPage } from "@/lib/auth/session";
import { AppError } from "@/lib/errors";
import { duration, MODE_LABEL, plural, seconds } from "@/lib/format";
import { getAnalytics } from "@/services/learners";
import { getResults, type SessionResults } from "@/services/sessions";

export const metadata: Metadata = { title: "Results" };

const verdict = (acc: number) =>
  acc === 100 ? "Every one right" : acc >= 80 ? "Strong result" : acc >= 50 ? "Solid ground, with gaps" : "Now you know where to start";

/** The report in sentences. Every clause comes from the stored answers. */
function story(r: SessionResults): string[] {
  const out: string[] = [];
  if (r.mode === "adaptive" && r.path.length) {
    const from = r.path[0].served;
    const to = r.path.at(-1)!.target;
    out.push(from === to ? `You started and finished at ${DIFFICULTY_LABEL[to]}.` : `You started at ${DIFFICULTY_LABEL[from]} and finished at ${DIFFICULTY_LABEL[to]}.`);
  }
  const up = [...r.concepts].sort((a, b) => b.after - b.before - (a.after - a.before))[0];
  if (up && up.after - up.before >= 1) out.push(`${up.concept} improved the most, from ${Math.round(up.before)} to ${Math.round(up.after)}.`);
  if (r.weakest) out.push(`${r.weakest.concept} needs work: ${r.weakest.correct} of ${r.weakest.answered} right.`);
  if (r.hints) out.push(`You used ${plural(r.hints, "hint")}, so ${r.hints === 1 ? "that answer" : "those answers"} counted for less.`);
  return out;
}

export default async function ResultsPage({ params }: PageProps<"/results/[sessionId]">) {
  const user = await requireUserPage();
  const { sessionId } = await params;
  let r: SessionResults;
  try {
    r = await getResults(user, sessionId);
  } catch (e) {
    if (e instanceof AppError && e.code === "not_found") notFound();
    if (e instanceof AppError && e.code === "conflict") redirect("/practice");
    throw e;
  }
  const { analytics } = await getAnalytics(user, 14);
  const skipped = r.length - r.review.length;
  const next = [
    ...(r.weakest
      ? [{
          id: "this", kind: "weak" as const, topic: r.weakest.topic, concept: r.weakest.concept, title: `Practice ${r.weakest.concept}`,
          reason: `You got ${r.weakest.correct} of ${r.weakest.answered} right in this quiz, and mastery is ${Math.round(r.weakest.after)}.`,
        }]
      : []),
    ...analytics.recommendations.filter((x) => x.concept !== r.weakest?.concept),
  ].slice(0, 3);

  return (
    <div className="space-y-5">
      <section className="panel-lit p-6 sm:p-9">
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone="brand">{MODE_LABEL[r.mode]}</Tag>
          {r.isDaily && <Tag tone="warn">Daily challenge</Tag>}
          {r.isSample && <Tag>Sample session</Tag>}
        </div>
        <div className="mt-6 grid items-end gap-x-14 gap-y-9 lg:grid-cols-[auto_minmax(0,1fr)]">
          <p className="display text-[5.5rem] leading-[0.85] sm:text-[8rem]" aria-label={`${r.correct} of ${r.length} right`}>
            {r.correct}<span className="text-muted-foreground/60">/{r.length}</span>
          </p>
          <div>
            <h1 className="display text-3xl sm:text-4xl">{verdict(r.accuracy)}</h1>
            <p className="mt-2 text-muted-foreground">{r.title}</p>
            <p className="mt-4 max-w-2xl leading-relaxed">{story(r).join(" ")}</p>
          </div>
        </div>
        <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-line pt-7 sm:grid-cols-4">
          {[
            ["Score", `${r.score}`, `of ${r.maxScore}`],
            ["XP earned", `+${r.xpAwarded}`, r.isSample ? "Sample session" : r.isDaily ? "Bonus once a day" : "10 per right answer, 25 to finish"],
            ["Average answer", r.review.length ? seconds(r.avgResponseMs) : "–", "per question"],
            ["Time taken", duration(r.durationMs), skipped ? `${skipped} not answered` : "start to finish"],
          ].map(([k, v, n]) => (
            <div key={k}>
              <dt className="text-sm text-muted-foreground">{k}</dt>
              <dd className="mt-1.5 text-3xl font-semibold tracking-tight">{v}</dd>
              <dd className="mt-1 text-sm text-muted-foreground">{n}</dd>
            </div>
          ))}
        </dl>
        {r.newAchievements.length > 0 && (
          <p className="mt-7 flex animate-pop items-center gap-3 rounded-xl bg-warn/10 p-4">
            <Award className="size-5 shrink-0 text-warn" aria-hidden="true" />
            <span>Unlocked: <strong className="font-medium">{r.newAchievements.map((a) => a.name).join(", ")}</strong></span>
            <Link href="/achievements" className="ml-auto shrink-0 text-sm text-brand-text hover:underline">See all</Link>
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-2.5">
          {r.weakest ? (
            <StartQuizButton size="lg" focus={{ topic: r.weakest.topic, concept: r.weakest.concept }}>Practice {r.weakest.concept}</StartQuizButton>
          ) : (
            <Button asChild size="lg"><Link href="/practice">Pick the next topic</Link></Button>
          )}
          {!r.isDaily && !r.isSample && (
            <StartQuizButton size="lg" variant="outline" quizId={r.quizId} mode={r.mode}><RotateCcw aria-hidden="true" /> Retake</StartQuizButton>
          )}
          <TutorButton size="lg" subject={{ context: { kind: "session", sessionId: r.id }, title: r.title, about: `${r.correct} of ${r.length} right.` }}>Revision summary</TutorButton>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        {r.mode === "adaptive" && (
          <section className="panel p-6 sm:p-7">
            <SectionTitle hint="One step per question. Height is the difficulty you were served.">Your path</SectionTitle>
            <Trace points={r.path.map((p) => ({ difficulty: p.served, correct: p.correct }))} total={Math.max(10, r.path.length)} className="mt-6" />
            <div className="mt-4"><TraceKey /></div>
          </section>
        )}
        <section className={`panel p-6 sm:p-7 ${r.mode === "adaptive" ? "" : "xl:col-span-2"}`}>
          <SectionTitle hint="Before this quiz, and now.">Concept mastery</SectionTitle>
          <ul className="space-y-5">
            {r.concepts.map((c) => {
              const d = Math.round(c.after - c.before);
              return (
                <li key={`${c.topic}${c.concept}`}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span><span className="font-medium">{c.concept}</span> <span className="ml-1.5 text-muted-foreground">{c.correct} of {c.answered} right</span></span>
                    <span className="num shrink-0"><span className="text-muted-foreground">{Math.round(c.before)} to </span>{Math.round(c.after)} <span className={d > 0 ? "text-success-text" : d < 0 ? "text-danger" : "text-muted-foreground"}>({d > 0 ? "+" : d < 0 ? "−" : ""}{Math.abs(d)})</span></span>
                  </div>
                  <Meter value={c.after} tone={masteryTone(c.after)} label={`${c.concept} mastery`} />
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {next.length > 0 && (
        <section className="panel p-6 sm:p-7">
          <SectionTitle hint="Based on this quiz and everything before it.">What to do next</SectionTitle>
          <RecommendationList items={next} />
        </section>
      )}

      <section className="panel p-6 sm:p-7">
        <SectionTitle hint="Open a question to see the explanation and ask the tutor about it.">Review your answers</SectionTitle>
        {r.review.length === 0 && <p className="text-muted-foreground">No questions were answered in this session.</p>}
        <ol className="divide-y divide-line">
          {r.review.map(({ question: q, answer: a, correctAnswerIndex, explanation }, i) => (
            <li key={q.id}>
              <details className="group" open={!a.correct && i === r.review.findIndex((x) => !x.answer.correct)}>
                <summary className="flex list-none items-start gap-4 py-4 [&::-webkit-details-marker]:hidden">
                  <span className="num w-6 shrink-0 pt-0.5 text-muted-foreground">{i + 1}</span>
                  <span className="min-w-0 flex-1 leading-relaxed">{q.question}</span>
                  <Tag tone={a.correct ? "success" : "danger"}>{a.correct ? (a.hintUsed ? "Right, with hint" : "Right") : a.timedOut ? "Timed out" : "Wrong"}</Tag>
                  <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="pb-6 sm:pl-10">
                  <dl className="grid gap-2 text-sm sm:text-base">
                    {!a.correct && a.selectedIndex !== null && <div><dt className="inline text-muted-foreground">You chose: </dt><dd className="inline">{q.options[a.selectedIndex]}</dd></div>}
                    <div><dt className="inline text-muted-foreground">Correct answer: </dt><dd className="inline font-medium text-success-text">{q.options[correctAnswerIndex]}</dd></div>
                  </dl>
                  <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">{explanation}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <TutorButton size="sm" subject={{
                      context: { kind: "question", sessionId: r.id, questionId: q.id }, title: q.concept, about: q.question,
                      practice: { topic: q.topic, concept: q.concept },
                    }}>{a.correct ? "Ask the tutor" : "Explain my mistake"}</TutorButton>
                    <p className="text-sm text-muted-foreground">{q.concept}, {DIFFICULTY_LABEL[q.difficulty]}, {seconds(a.responseMs)}</p>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
