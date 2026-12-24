"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock3, Lightbulb, LoaderCircle, LogOut, TrendingDown, TrendingUp, TriangleAlert, Trophy, Undo2, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Trace, type TracePoint } from "@/components/brand/trace";
import { Tag, type Tone } from "@/components/common/ui";
import { OptionCard, type OptionState } from "@/components/quiz/option-card";
import { TutorButton } from "@/components/tutor/tutor-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DIFFICULTY_LABEL, QUIZ_REQUEST_TIMEOUT_MS, QUIZ_RETRY_MS } from "@/constants/config";
import { useNow } from "@/hooks/use-now";
import { api, ApiError, messageOf } from "@/lib/client-api";
import { clock, MODE_LABEL } from "@/lib/format";
import type { AnswerResult, Feedback, SessionView } from "@/services/sessions";
import type { EngineEventKind, PickReason, PublicQuestion } from "@/types";

const EVENT: Record<EngineEventKind, { icon: LucideIcon; tone: Tone }> = {
  difficulty_up: { icon: TrendingUp, tone: "signal" },
  difficulty_down: { icon: TrendingDown, tone: "neutral" },
  reinforce: { icon: Undo2, tone: "warn" },
  mastery_up: { icon: TrendingUp, tone: "success" },
  challenge_unlocked: { icon: Trophy, tone: "brand" },
};

function why(p: PickReason): string {
  switch (p.kind) {
    case "opening": return `Starting at ${DIFFICULTY_LABEL[p.target]}, based on your mastery so far.`;
    case "reinforce": return `Back to ${p.concept}, because you missed it earlier.`;
    case "focus": return `${p.concept} is the concept you chose to focus on.`;
    case "weakest": return `${p.concept} is one of your weakest concepts here.`;
    case "level": return `Matched to your current level, ${DIFFICULTY_LABEL[p.target]}.`;
  }
}

const call = <T,>(path: string, body?: unknown) => api<T>(path, body, undefined, QUIZ_REQUEST_TIMEOUT_MS);

export function QuizPlayer({ initial }: { initial: SessionView }) {
  const router = useRouter();
  const [view, setView] = useState(initial);
  const [question, setQuestion] = useState<PublicQuestion | null>(initial.question);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState<"answer" | "next" | "hint" | "finish" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);
  // How far this device's clock is from the server's.
  const [offset, setOffset] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const lock = useRef(false);
  /** The question, or exam, whose clock already ran out and was reported. */
  const fired = useRef<string | null>(null);
  const failed = useRef(false);

  const exam = view.mode === "exam";
  const done = view.status === "completed";
  const number = Math.min(view.length, view.answered + (feedback ? 0 : 1));

  const receive = useCallback((v: SessionView) => {
    setView(v);
    setOffset(v.serverNow - Date.now());
  }, []);
  const leave = useCallback(() => router.push(`/results/${view.id}`), [router, view.id]);

  // The first view was rendered on the server, so measure the clock once we are in the browser.
  useEffect(() => {
    let live = true;
    call<SessionView>(`/sessions/${initial.id}`).then((v) => live && setOffset(v.serverNow - Date.now()), () => {});
    return () => { live = false; };
  }, [initial.id]);

  const show = useCallback((v: SessionView) => {
    receive(v);
    setQuestion(v.question);
    setSelected(null);
    setFeedback(null);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }, [receive]);

  /** After a lost reply, the server may be a step ahead. Returns true once the screen has moved on to match it. */
  const catchUp = useCallback(async () => {
    const path = `/sessions/${view.id}`;
    let v = await call<SessionView>(path);
    if (v.status === "active" && !v.question) v = await call<SessionView>(`${path}/${v.answered < v.length ? "next" : "finish"}`, {});
    if (v.status === "completed") leave();
    else if (v.question?.id !== question?.id) {
      show(v);
      toast.info("Your last answer was saved. Carrying on from there.");
    } else {
      receive(v);
      return false;
    }
    return true;
  }, [view.id, question, leave, show, receive]);

  /** One request at a time, so a double click or a held key can never answer twice. */
  const run = useCallback(async (kind: NonNullable<typeof busy>, task: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(kind);
    setError(null);
    try {
      await task();
      failed.current = false;
    } catch (e) {
      const behind = e instanceof ApiError && (e.code === "network" || e.code === "conflict");
      if (behind && (await catchUp().catch(() => false))) return;
      failed.current = true;
      fired.current = null;
      setError(messageOf(e));
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }, [catchUp]);

  const submit = useCallback((choice: number | null) => {
    if (!question || feedback) return;
    void run("answer", async () => {
      const r = await call<AnswerResult>(`/sessions/${view.id}/answer`, { questionId: question.id, selectedIndex: choice });
      if (r.feedback) {
        receive(r.view);
        setFeedback(r.feedback);
      } else if (r.completed) {
        receive(r.view);
        leave();
      } else show(r.view);
    });
  }, [question, feedback, run, view.id, receive, leave, show]);

  const next = useCallback(() => {
    if (done) return leave();
    void run("next", async () => show(await call<SessionView>(`/sessions/${view.id}/next`, {})));
  }, [done, leave, run, show, view.id]);

  const hint = useCallback(() => {
    void run("hint", async () => receive(await call<SessionView>(`/sessions/${view.id}/hint`, {})));
  }, [run, receive, view.id]);

  const finish = useCallback(() => {
    void run("finish", async () => {
      await call(`/sessions/${view.id}/finish`, {});
      leave();
    });
  }, [run, leave, view.id]);

  /* ------------------------------------------------------------- clock */
  const ticking = view.deadline !== null && !feedback && !done;
  const now = useNow(200, ticking);
  const left = ticking && now !== null && offset !== null ? view.deadline! - (now + offset) : null;
  const expired = left !== null && left <= 0;
  useEffect(() => {
    if (!expired || busy) return;
    const key = exam ? "exam" : question?.id;
    if (!key || fired.current === key) return;
    // The server decides whether time is really up. This only tells it to look, and again if that got lost.
    const id = setTimeout(() => {
      fired.current = key;
      if (exam) finish();
      else submit(null);
    }, failed.current ? QUIZ_RETRY_MS : 0);
    return () => clearTimeout(id);
  }, [expired, busy, exam, question, finish, submit]);

  /* ---------------------------------------------------------- keyboard */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || exiting) return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [role=dialog], [role=menu]")) return;
      const n = Number(e.key);
      if (!feedback && question && n >= 1 && n <= question.options.length) {
        setSelected(n - 1);
      } else if (e.key === "Enter" && !(el.closest("button, a") && !el.closest("[role=radio]"))) {
        e.preventDefault();
        if (feedback) next();
        else if (selected !== null) submit(selected);
      } else if (e.key.toLowerCase() === "h" && !feedback && question?.hasHint && !exam && !view.hint) {
        hint();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [question, feedback, selected, submit, next, hint, exam, exiting, view.hint]);

  const optionState = (i: number): OptionState => {
    if (!feedback) return selected === i ? "selected" : "idle";
    if (i === feedback.correctAnswerIndex) return "right";
    return i === feedback.selectedIndex ? "wrong" : "faded";
  };
  const trail: TracePoint[] = view.engine
    ? [...view.engine.trail, ...(feedback || !question ? [] : [{ difficulty: question.difficulty }])]
    : [];
  const part = left === null || !view.limitSeconds ? 1 : Math.max(0, Math.min(1, left / (view.limitSeconds * 1000)));
  const urgent = left !== null && left < (exam ? 30_000 : 6_000);

  return (
    <>
      <header>
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon-sm" className="-ml-2 text-muted-foreground" onClick={() => setExiting(true)} aria-label="Exit quiz"><LogOut className="rotate-180" /></Button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{view.title}</p>
            <p className="text-sm text-muted-foreground">{MODE_LABEL[view.mode]}, question <span className="num text-foreground">{number}</span> of {view.length}</p>
          </div>
          {view.deadline !== null && !done && (
            <p className={cn("num flex items-center gap-2 text-2xl", urgent && "text-danger")} role="timer" aria-label="Time left">
              <Clock3 className="size-5 text-muted-foreground" aria-hidden="true" />
              {left === null ? "–:––" : clock(left)}
            </p>
          )}
          <p className="pl-2 text-right">
            <span className="num block text-2xl leading-none">{view.score ?? "–"}</span>
            <span className="text-xs text-muted-foreground">{exam ? "scored at the end" : "points"}</span>
          </p>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={view.length} aria-valuenow={view.answered}>
          <div className="h-full origin-left rounded-full bg-brand shadow-[0_0_18px_2px_rgb(139_92_246/0.7)] transition-transform duration-500 ease-(--ease-out-quint)" style={{ transform: `scaleX(${view.answered / view.length})` }} />
        </div>
        {view.deadline !== null && !done && (
          <div className="mt-1.5 h-1 overflow-hidden rounded-full" aria-hidden="true">
            <div className={cn("h-full origin-left rounded-full transition-transform duration-200 ease-linear", urgent ? "bg-danger" : "bg-signal/70")} style={{ transform: `scaleX(${part})` }} />
          </div>
        )}
      </header>

      <main className="flex flex-1 flex-col pt-6 sm:pt-8">
        <AnimatePresence mode="wait" initial={false}>
          {question && (
            <motion.div key={question.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
              <section className="panel-lit p-5 sm:p-9">
                <div className="flex flex-wrap items-center gap-2">
                  <Tag tone="signal">{question.concept}</Tag>
                  <Tag>{DIFFICULTY_LABEL[question.difficulty]}</Tag>
                  {view.engine?.pick && !feedback && <p className="ml-1 text-sm text-muted-foreground">{why(view.engine.pick)}</p>}
                </div>
                <h1 ref={heading} tabIndex={-1} className="mt-5 text-2xl leading-snug font-semibold tracking-tight text-pretty outline-none sm:text-[1.9rem]">{question.question}</h1>

                <div role="radiogroup" aria-label="Answers" className={cn("mt-7 grid gap-3", question.options.length > 2 && question.options.every((o) => o.length < 60) && "md:grid-cols-2", question.options.length === 2 && "sm:grid-cols-2")}>
                  {question.options.map((o, i) => (
                    <OptionCard key={i} index={i} text={o} state={optionState(i)} disabled={!!feedback || busy === "answer"} onSelect={() => setSelected(i)} />
                  ))}
                </div>

                {view.hint && !feedback && (
                  <p className="mt-5 flex animate-rise gap-3 rounded-xl bg-warn/8 p-4 text-sm leading-relaxed"><Lightbulb className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden="true" /><span>{view.hint} <span className="text-muted-foreground">A right answer now counts as assisted.</span></span></p>
                )}

                {feedback && <FeedbackPanel f={feedback} />}

                {error && <p role="alert" className="mt-5 flex items-center gap-2 text-sm text-danger"><TriangleAlert className="size-4 shrink-0" aria-hidden="true" /> {error}</p>}

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {feedback ? (
                    <>
                      <Button size="lg" onClick={next} disabled={!!busy} autoFocus>
                        {busy === "next" && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                        {done ? "See your results" : "Continue"} <ArrowRight aria-hidden="true" />
                      </Button>
                      <TutorButton size="lg" subject={{
                        context: { kind: "question", sessionId: view.id, questionId: question.id },
                        title: question.concept, about: question.question,
                        practice: { topic: question.topic, concept: question.concept },
                      }}>
                        {feedback.correct ? "Ask the tutor" : "Explain my mistake"}
                      </TutorButton>
                    </>
                  ) : (
                    <>
                      <Button size="lg" onClick={() => submit(selected)} disabled={selected === null || !!busy}>
                        {busy === "answer" && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                        {exam && view.answered + 1 === view.length ? "Submit and finish" : "Submit answer"}
                      </Button>
                      {!exam && question.hasHint && !view.hint && (
                        <Button size="lg" variant="ghost" onClick={hint} disabled={!!busy} className="text-muted-foreground"><Lightbulb aria-hidden="true" /> Hint</Button>
                      )}
                      <p className="ml-auto hidden text-sm text-muted-foreground md:block">
                        <Key>1</Key> to <Key>{question.options.length}</Key> to choose, <Key>Enter</Key> to submit
                      </p>
                    </>
                  )}
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>

        {view.engine && (
          <section className="mt-6 grid items-center gap-x-10 gap-y-3 px-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-3" aria-label="Difficulty path">
            <Trace points={trail} total={Math.max(view.length, 8)} />
            <div className="text-sm sm:text-right">
              <p className="text-muted-foreground">Current level</p>
              <p className="text-lg font-medium text-signal">{DIFFICULTY_LABEL[view.engine.level]}</p>
              <p className="mt-1 text-muted-foreground">
                {view.engine.level === "expert" ? "Top level reached" : view.engine.correctStreak > 0 ? `${3 - view.engine.correctStreak} more right to level up` : "3 right in a row to level up"}
              </p>
            </div>
          </section>
        )}
        {exam && !done && (
          <Button variant="ghost" className="mt-6 self-start text-muted-foreground" onClick={() => setExiting(true)}>Hand in early</Button>
        )}
      </main>

      <Dialog open={exiting} onOpenChange={setExiting}>
        <DialogContent className="p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl">{exam ? "Leave this exam?" : "Leave this quiz?"}</DialogTitle>
            <DialogDescription className="leading-relaxed">
              {exam
                ? "The clock keeps running if you leave. You can also hand it in now, and unanswered questions will count as wrong."
                : view.deadline !== null
                  ? "Your answers so far are saved, and you can resume from the Practice Arena. The timer on this question keeps running."
                  : "Your answers so far are saved, and you can resume from the Practice Arena."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 border-0 bg-transparent p-0">
            {exam && <Button variant="outline" onClick={() => { setExiting(false); finish(); }}>Hand in now</Button>}
            <Button variant="outline" onClick={() => router.push("/practice")}>Leave</Button>
            <DialogClose asChild><Button>Keep going</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const Key = ({ children }: { children: React.ReactNode }) => (
  <kbd className="num mx-0.5 rounded border border-line-strong bg-elevated px-1.5 py-0.5 text-xs text-foreground">{children}</kbd>
);

function FeedbackPanel({ f }: { f: Feedback }) {
  const delta = Math.round((f.masteryAfter - f.masteryBefore) * 10) / 10;
  return (
    <div className="mt-6 animate-rise border-t border-line pt-6" role="status">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className={cn("text-xl font-semibold tracking-tight", f.correct ? "text-success-text" : "text-danger")}>
          {f.correct ? `Correct, +${f.points}` : f.timedOut ? "Time ran out" : "Not quite"}
        </p>
        {f.events.map((e) => {
          const { icon, tone } = EVENT[e.kind];
          return <Tag key={e.kind} icon={icon} tone={tone} className="animate-pop">{e.message}</Tag>;
        })}
      </div>
      <p className="mt-3 max-w-3xl leading-relaxed sm:text-[1.05rem]">{f.explanation}</p>
      <p className="mt-3 text-sm text-muted-foreground">
        {f.concept} mastery {delta === 0 ? "stays at" : delta > 0 ? "rises to" : "falls to"} <span className="num text-foreground">{Math.round(f.masteryAfter)}</span>
        {delta !== 0 && <> ({delta > 0 ? "+" : "−"}{Math.abs(delta)})</>}
      </p>
    </div>
  );
}
