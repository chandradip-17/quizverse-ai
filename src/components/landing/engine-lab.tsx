"use client";

import { useState } from "react";
import { Check, Lightbulb, RotateCcw, X } from "lucide-react";
import { Meter, masteryTone } from "@/components/common/ui";
import { Trace, TraceKey, type TracePoint } from "@/components/brand/trace";
import { Button } from "@/components/ui/button";
import { ADAPTIVE, DIFFICULTY_LABEL } from "@/constants/config";
import { advance, initialEngineState, nextMasteryScore } from "@/lib/adaptive/engine";

const start = () => ({
  engine: initialEngineState("beginner"),
  mastery: 0,
  trail: [] as TracePoint[],
  log: "Answer a few questions and watch what the engine does.",
});

/** Runs the production engine functions in the browser. Nothing here is a mock-up of the rules. */
export function EngineLab() {
  const [s, set] = useState(start);
  const full = s.trail.length >= 14;
  const go = (correct: boolean, hintUsed = false) =>
    set((p) => {
      const o = { concept: "Concept", topic: "Topic", difficulty: p.engine.difficulty, correct, hintUsed, responseMs: 5000 };
      const { state, events } = advance(p.engine, o, true);
      const mastery = nextMasteryScore(p.mastery, o);
      const delta = Math.round((mastery - p.mastery) * 10) / 10;
      const move = delta === 0 ? "Mastery holds" : `Mastery ${delta > 0 ? "up" : "down"} ${Math.abs(delta)}`;
      return {
        engine: state,
        mastery,
        trail: [...p.trail, { difficulty: p.engine.difficulty, correct }],
        log: [move, ...events.map((e) => e.message)].join(". ") + ".",
      };
    });
  return (
    <div className="panel p-5 sm:p-8">
      <div className="flex items-end justify-between gap-6">
        <div>
          <p className="text-sm text-muted-foreground">Concept mastery</p>
          <p className="num mt-1 text-5xl font-medium">{Math.round(s.mastery)}</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">Next question</p>
          <p className="mt-1 text-xl font-medium text-signal">{DIFFICULTY_LABEL[s.engine.difficulty]}</p>
        </div>
      </div>
      <Meter value={s.mastery} tone={masteryTone(s.mastery)} label="Concept mastery" className="mt-4 h-2.5" />
      <Trace points={full ? s.trail : [...s.trail, { difficulty: s.engine.difficulty }]} total={14} className="mt-7" />
      <div className="mt-3"><TraceKey /></div>
      <p className="mt-5 min-h-12 text-sm leading-relaxed" aria-live="polite">{s.log}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => go(true)} disabled={full}><Check aria-hidden="true" /> Right</Button>
        <Button variant="outline" onClick={() => go(true, true)} disabled={full}><Lightbulb aria-hidden="true" /> Right, with a hint</Button>
        <Button variant="outline" onClick={() => go(false)} disabled={full}><X aria-hidden="true" /> Wrong</Button>
        <Button variant="ghost" onClick={() => set(start())} disabled={s.trail.length === 0}><RotateCcw aria-hidden="true" /> Reset</Button>
      </div>
      <p className="mt-5 border-t border-line pt-4 text-sm leading-relaxed text-muted-foreground">
        These buttons call the same functions the quiz player uses. {ADAPTIVE.correctToLevelUp} unassisted right answers in a row raise the level, and {ADAPTIVE.wrongToLevelDown} misses in a row lower it.
      </p>
    </div>
  );
}
