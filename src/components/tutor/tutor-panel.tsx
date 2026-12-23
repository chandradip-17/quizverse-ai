"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BookOpenText, Dumbbell, LoaderCircle, SendHorizontal, Sparkles, TriangleAlert } from "lucide-react";
import { Notice, Tag } from "@/components/common/ui";
import { StartQuizButton } from "@/components/quiz/start-quiz-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { api, messageOf } from "@/lib/client-api";
import type { TutorAction, TutorInput } from "@/lib/validation/schemas";
import type { TutorReply } from "@/services/tutor";

export interface TutorSubject {
  context: TutorInput["context"];
  title: string;
  /** What the learner is looking at, quoted at the top of the panel. */
  about: string;
  practice?: { topic: string; concept: string };
}

const ACTIONS: Record<TutorInput["context"]["kind"], [TutorAction, string][]> = {
  question: [["mistake", "Explain my mistake"], ["simplify", "Explain simply"], ["example", "Give an example"], ["others", "Why not the others?"], ["memory", "Memory trick"]],
  session: [["summary", "Short revision summary"]],
  concept: [["simplify", "Explain simply"], ["example", "Give an example"], ["memory", "Memory trick"], ["summary", "Short summary"]],
};

type Turn = { id: number; ask: string; reply?: TutorReply; error?: string; retry: () => void };

const Ctx = createContext<(s: TutorSubject) => void>(() => {});
export const useTutor = () => useContext(Ctx);

export function TutorProvider({ live, children }: { live: boolean; children: React.ReactNode }) {
  const [subject, setSubject] = useState<TutorSubject | null>(null);
  const [open, setOpen] = useState(false);
  const show = useCallback((s: TutorSubject) => {
    setSubject(s);
    setOpen(true);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          {subject && <Conversation key={JSON.stringify(subject.context)} subject={subject} live={live} />}
        </SheetContent>
      </Sheet>
    </Ctx.Provider>
  );
}

function Conversation({ subject, live }: { subject: TutorSubject; live: boolean }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  const actions = useMemo(() => ACTIONS[subject.context.kind], [subject]);

  // Braces matter: newer browsers return a promise here, and React would call it as a cleanup.
  useEffect(() => {
    void end.current?.scrollIntoView({ block: "end" });
  }, [turns]);

  async function ask(action: TutorAction, label: string, message?: string) {
    if (busy) return;
    setBusy(true);
    const id = ++nextId.current;
    const patch = (p: Partial<Turn>) => setTurns((t) => t.map((x) => (x.id === id ? { ...x, ...p } : x)));
    setTurns((t) => [...t, { id, ask: label, retry: () => void ask(action, label, message) }]);
    try {
      patch({ reply: await api<TutorReply>("/tutor", { context: subject.context, action, message }) });
    } catch (e) {
      patch({ error: messageOf(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-line p-5 pr-14">
        <SheetTitle className="flex items-center gap-2.5 text-lg">
          Tutor
          {live ? <Tag tone="signal" icon={Sparkles}>Live AI</Tag> : <Tag icon={BookOpenText}>Curated notes</Tag>}
        </SheetTitle>
        <SheetDescription className="mt-2 line-clamp-3 leading-relaxed">
          <span className="font-medium text-foreground">{subject.title}</span> {subject.about}
        </SheetDescription>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto p-5" aria-live="polite">
        {!live && (
          <Notice icon={BookOpenText}>
            <strong>Live AI is off.</strong> Answers come from notes written for each concept, not from a model.
          </Notice>
        )}
        {turns.length === 0 && live && (
          <p className="text-sm leading-relaxed text-muted-foreground">Pick a question below, or type your own.</p>
        )}
        {turns.map((t) => (
          <div key={t.id} className="space-y-3">
            <p className="ml-auto w-fit max-w-[85%] rounded-xl rounded-br-sm bg-brand/20 px-3.5 py-2.5 text-sm">{t.ask}</p>
            {t.reply ? (
              <div className="animate-rise space-y-2.5">
                {t.reply.notice && <p className="text-sm text-warn">{t.reply.notice}</p>}
                <p className="text-[0.95rem] leading-relaxed whitespace-pre-line">{t.reply.text}</p>
                <p className="text-xs text-muted-foreground">
                  {t.reply.source === "ai" ? "Written by Claude. Check anything important." : "From the curated notes."}
                </p>
              </div>
            ) : t.error ? (
              <div role="alert" className="space-y-2.5">
                <Notice icon={TriangleAlert} tone="danger">{t.error}</Notice>
                <Button size="sm" variant="outline" onClick={t.retry} disabled={busy}>Try again</Button>
              </div>
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Thinking it through</p>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>

      <div className="space-y-3 border-t border-line p-5">
        <div className="flex flex-wrap gap-2">
          {actions.map(([a, label]) => (
            <Button key={a} size="sm" variant="outline" disabled={busy} onClick={() => ask(a, label)}>{label}</Button>
          ))}
          {subject.practice && (
            <StartQuizButton size="sm" variant="outline" focus={subject.practice}><Dumbbell aria-hidden="true" /> Practice this concept</StartQuizButton>
          )}
        </div>
        {live && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const message = text.trim();
              if (!message) return;
              setText("");
              void ask("question", message, message);
            }}
          >
            <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Ask about this" aria-label="Ask the tutor" />
            <Button type="submit" size="icon" className="size-11" disabled={busy || !text.trim()} aria-label="Send"><SendHorizontal /></Button>
          </form>
        )}
      </div>
    </div>
  );
}
