"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, RotateCcw, Timer, X } from "lucide-react";
import { cn } from "cn";
import { Trace, type TracePoint } from "@/components/brand/trace";
import { Button } from "@/components/ui/button";
import { DIFFICULTY_LABEL } from "@/constants/config";
import { advance, initialEngineState } from "@/lib/adaptive/engine";
import type { Difficulty, EngineEvent } from "@/types";

/** A short scripted round. These questions exist only here, so no answer key is shipped to the browser. */
const ROUND: { concept: string; q: string; options: string[]; answer: number; auto: number }[] = [
  { concept: "Intervals", q: "How many semitones are in one octave?", options: ["8", "10", "12", "14"], answer: 2, auto: 2 },
  { concept: "Rhythm", q: "What does a dot after a note do to its length?", options: ["Doubles it", "Adds half again", "Halves it", "Nothing"], answer: 1, auto: 1 },
  { concept: "Intervals", q: "Which note is a perfect fifth above C?", options: ["F", "A", "E", "G"], answer: 3, auto: 3 },
  { concept: "Harmony", q: "Which interval is also called the tritone?", options: ["Augmented fourth", "Minor sixth", "Major third", "Perfect fourth"], answer: 0, auto: 3 },
];
const SECONDS = 15;

interface Play {
  i: number;
  picked: number | null;
  left: number;
  state: ReturnType<typeof initialEngineState>;
  trail: TracePoint[];
  event: EngineEvent | null;
  score: number;
}
const fresh = (): Play => ({
  i: 0, picked: null, left: SECONDS, state: initialEngineState("intermediate"), trail: [], event: null, score: 0,
});

function answer(p: Play, choice: number): Play {
  if (p.picked !== null) return p;
  const item = ROUND[p.i];
  const correct = choice === item.answer;
  const served: Difficulty = p.state.difficulty;
  const { state, events } = advance(
    p.state,
    { concept: item.concept, topic: "Music theory", difficulty: served, correct, hintUsed: false, responseMs: 3000 },
    true,
  );
  return {
    ...p,
    picked: choice,
    state,
    trail: [...p.trail, { difficulty: served, correct }],
    event: events[0] ?? (correct ? { kind: "mastery_up", message: "Mastery improved" } : null),
    score: p.score + (correct ? 100 : 0),
  };
}

export function HeroPreview() {
  const [play, setPlay] = useState<Play>(fresh);
  const [auto, setAuto] = useState(true);
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const item = ROUND[play.i];
  const open = play.picked === null;
  const finished = !open && play.i === ROUND.length - 1;

  const next = useCallback(
    () => setPlay((p) => (p.i < ROUND.length - 1 ? { ...p, i: p.i + 1, picked: null, left: SECONDS, event: null } : p)),
    [],
  );

  // The clock runs only while the preview is on screen.
  useEffect(() => {
    if (!open) return;
    const id = setInterval(() => {
      if (document.hidden) return;
      setPlay((p) => (p.picked !== null ? p : p.left <= 1 ? answer({ ...p, left: 0 }, -1) : { ...p, left: p.left - 1 }));
    }, 1000);
    return () => clearInterval(id);
  }, [open, play.i]);

  // It plays itself once, and hands over as soon as someone touches it.
  useEffect(() => {
    if (!auto || reduced || finished) return;
    const id = setTimeout(() => (open ? setPlay((p) => answer(p, ROUND[p.i].auto)) : next()), open ? 3000 : 2200);
    return () => clearTimeout(id);
  }, [auto, reduced, open, finished, play.i, next]);

  const trail = open ? [...play.trail, { difficulty: play.state.difficulty }] : play.trail;

  return (
    <div
      ref={box}
      className="panel-lit p-5 shadow-[0_40px_120px_-40px_rgb(139_92_246/0.45)] sm:p-7"
      onPointerDown={() => setAuto(false)}
      onKeyDown={() => setAuto(false)}
      role="group"
      aria-label="Try a sample round"
    >
      <div className="flex items-center justify-between gap-4 text-sm">
        <p className="text-muted-foreground">
          Music theory, question <span className="num text-foreground">{play.i + 1}</span> of {ROUND.length}
        </p>
        <p className="num inline-flex items-center gap-1.5 text-base">
          <Timer className="size-4 text-muted-foreground" aria-hidden="true" />
          0:{String(play.left).padStart(2, "0")}
        </p>
      </div>
      <div className="mt-3 h-1.5 rounded-full bg-elevated" aria-hidden="true">
        <div
          className="h-full origin-left rounded-full bg-brand shadow-[0_0_16px_1px_rgb(139_92_246/0.75)] transition-transform duration-700 ease-(--ease-out-quint)"
          style={{ transform: `scaleX(${(play.i + (open ? 0 : 1)) / ROUND.length})` }}
        />
      </div>

      <p className="mt-6 min-h-16 text-xl leading-snug font-medium tracking-tight sm:text-2xl">{item.q}</p>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {item.options.map((o, i) => {
          const right = !open && i === item.answer;
          const wrong = !open && i === play.picked && i !== item.answer;
          return (
            <button
              key={`${play.i}-${o}`}
              type="button"
              disabled={!open}
              onClick={() => setPlay((p) => answer(p, i))}
              className={cn(
                "flex min-h-13 items-center gap-3 rounded-xl border border-line-strong bg-white/[0.025] px-3.5 text-left text-[0.95rem] transition-colors",
                open && "hover:border-brand hover:bg-brand/12",
                right && "border-success bg-success/14",
                wrong && "border-danger bg-danger/12",
                !open && !right && !wrong && "opacity-55",
              )}
            >
              <span className="num grid size-7 shrink-0 place-items-center rounded-md bg-elevated text-sm text-muted-foreground">
                {right ? <Check className="size-4 text-success-text" aria-label="Correct" /> : wrong ? <X className="size-4 text-danger" aria-label="Wrong" /> : i + 1}
              </span>
              {o}
            </button>
          );
        })}
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <div className="flex min-h-9 items-center justify-between gap-3">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={play.event?.message ?? play.state.difficulty}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className={cn("text-sm font-medium", play.event ? "text-signal" : "text-muted-foreground")}
              aria-live="polite"
            >
              {play.event?.message ?? `Level: ${DIFFICULTY_LABEL[play.state.difficulty]}`}
            </motion.p>
          </AnimatePresence>
          {!open &&
            (finished ? (
              <Button size="sm" variant="outline" onClick={() => setPlay(fresh())}>
                <RotateCcw aria-hidden="true" /> Play again
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={next}>
                Next question
              </Button>
            ))}
        </div>
        <Trace points={trail} total={8} className="mt-3" />
      </div>
    </div>
  );
}
