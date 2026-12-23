"use client";

import { useRef, useState } from "react";
import { Bookmark, BookmarkCheck, BookOpenText, LoaderCircle, RefreshCw, Sparkles, TriangleAlert, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import { Field, Notice, Tag } from "@/components/common/ui";
import { Segmented } from "@/components/common/segmented";
import { Trace } from "@/components/brand/trace";
import { StartQuizButton } from "@/components/quiz/start-quiz-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, DIFFICULTY_LABEL, LANGUAGES, QUESTION_COUNTS, TIME_LIMITS } from "@/constants/config";
import { TOPICS } from "@/constants/topics";
import { api, ApiError, messageOf } from "@/lib/client-api";
import { generateSchema, type GenerateInput } from "@/lib/validation/schemas";
import type { QuizSummary } from "@/types";

const LEVEL_HELP: Record<GenerateInput["difficulty"], string> = {
  adaptive: "Starts from your current mastery and moves with your answers.",
  beginner: "Definitions and first ideas.",
  intermediate: "Applying the idea to a normal case.",
  advanced: "Combining ideas and spotting exceptions.",
  expert: "Edge cases and deeper reasoning.",
};
const FORMAT_LABEL = { multiple_choice: "Multiple choice", true_false: "True or false", mixed: "Mixed" } as const;

type Result = { quiz: QuizSummary; notice: string | null };

export function Generator({ live, initialTopic }: { live: boolean; initialTopic: string }) {
  const [form, setForm] = useState<GenerateInput>({
    topic: initialTopic, category: "Computer Science", difficulty: "adaptive", count: 10,
    format: "multiple_choice", language: "English", timeLimit: 0, preferBank: false,
  });
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [topicError, setTopicError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const set = <K extends keyof GenerateInput>(k: K, v: GenerateInput[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (k === "topic" || k === "category") setTopicError(undefined);
  };

  async function generate(over: Partial<GenerateInput> = {}) {
    if (busy) return;
    const parsed = generateSchema.safeParse({ ...form, ...over });
    if (!parsed.success) {
      setTopicError(parsed.error.issues[0].message);
      document.getElementById("topic")?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    if (window.innerWidth < 1024) panel.current?.scrollIntoView({ block: "start" });
    try {
      setResult(await api<Result>("/quizzes/generate", parsed.data));
    } catch (e) {
      setError({ code: e instanceof ApiError ? e.code : "internal", message: messageOf(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <form
        className="panel space-y-8 p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          void generate();
        }}
      >
        <Field label="Topic" htmlFor="topic" error={topicError} hint={live ? "Anything you want to learn." : "Matched to the closest curated topic."}>
          <Input
            id="topic" value={form.topic} maxLength={120} onChange={(e) => set("topic", e.target.value)}
            placeholder="Database normalization" className="h-13 text-base md:text-base" aria-invalid={!!topicError}
          />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {TOPICS.slice(0, 6).map((t) => (
              <Button key={t.slug} type="button" size="xs" variant="secondary" className="text-muted-foreground hover:text-foreground"
                onClick={() => setForm((f) => ({ ...f, topic: t.topic, category: t.category }))}>
                {t.topic}
              </Button>
            ))}
          </div>
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Category" htmlFor="category">
            <Select value={form.category} onValueChange={(v) => set("category", v as GenerateInput["category"])}>
              <SelectTrigger id="category" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Language" htmlFor="language" hint={live ? undefined : "Other languages need live AI."}>
            <Select value={form.language} onValueChange={(v) => set("language", v as GenerateInput["language"])}>
              <SelectTrigger id="language" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l} value={l} disabled={!live && l !== "English"}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        </div>

        <div className="space-y-2.5">
          <Label asChild><p>Difficulty</p></Label>
          <Segmented label="Difficulty" value={form.difficulty} onChange={(v) => set("difficulty", v)}
            options={(["adaptive", "beginner", "intermediate", "advanced", "expert"] as const).map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] }))} />
          <p className="text-sm text-muted-foreground">{LEVEL_HELP[form.difficulty]}</p>
        </div>

        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
          <div className="space-y-2.5">
            <Label asChild><p>Questions</p></Label>
            <Segmented label="Number of questions" value={form.count} onChange={(v) => set("count", v)} options={QUESTION_COUNTS.map((n) => ({ value: n, label: String(n) }))} />
          </div>
          <div className="space-y-2.5">
            <Label asChild><p>Time per question</p></Label>
            <Segmented label="Time per question" value={form.timeLimit} onChange={(v) => set("timeLimit", v)} options={TIME_LIMITS.map((n) => ({ value: n, label: n ? `${n}s` : "None" }))} />
          </div>
        </div>
        <div className="space-y-2.5">
          <Label asChild><p>Format</p></Label>
          <Segmented label="Question format" value={form.format} onChange={(v) => set("format", v)}
            options={(["multiple_choice", "true_false", "mixed"] as const).map((f) => ({ value: f, label: FORMAT_LABEL[f] }))} />
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <WandSparkles aria-hidden="true" />}
          {busy ? "Building your quiz" : live ? "Generate quiz" : "Build quiz"}
        </Button>
      </form>

      <div ref={panel} className="scroll-mt-20 lg:sticky lg:top-24" aria-live="polite">
        {busy ? (
          <Working live={live} topic={form.topic || form.category} />
        ) : error ? (
          <div className="panel space-y-5 p-6 sm:p-8" role="alert">
            <TriangleAlert className="size-8 text-danger" strokeWidth={1.6} aria-hidden="true" />
            <div>
              <h2 className="text-xl font-semibold tracking-tight">No quiz yet</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{error.message}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => generate()}><RefreshCw aria-hidden="true" /> Try again</Button>
              {error.code === "ai_unavailable" && form.language !== "English" && (
                <Button variant="outline" onClick={() => { set("language", "English"); void generate({ language: "English", preferBank: true }); }}>Use the English bank</Button>
              )}
            </div>
          </div>
        ) : result ? (
          <Ready key={result.quiz.id} result={result} onRegenerate={() => generate()} />
        ) : (
          <div className="panel p-6 sm:p-8">
            <h2 className="text-lg font-semibold tracking-tight">Your quiz appears here</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">You can look it over, save it or make another before you start.</p>
            <Trace className="mt-7 opacity-60" total={8} points={[]} />
            <Notice icon={live ? Sparkles : BookOpenText} tone={live ? "signal" : "neutral"} className="mt-7">
              {live ? (
                <><strong>Live AI is on.</strong> If it ever fails, you get a quiz from the curated bank, and the quiz says so.</>
              ) : (
                <><strong>Live AI is off.</strong> Quizzes come from a curated bank of 160 questions on ten topics.</>
              )}
            </Notice>
          </div>
        )}
      </div>
    </div>
  );
}

function Working({ live, topic }: { live: boolean; topic: string }) {
  return (
    <div className="panel-lit p-6 sm:p-8" role="status">
      <h2 className="text-xl font-semibold tracking-tight">Building a quiz on {topic}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {live ? "Writing questions and checking that each one has exactly one right answer. Longer quizzes can take a minute or two." : "Choosing questions you haven't seen recently."}
      </p>
      <div className="mt-7 space-y-3" aria-hidden="true">
        {[92, 78, 86, 64].map((w, i) => (
          <div key={w} className="flex items-center gap-3">
            <span className="size-7 shrink-0 animate-breathe rounded-md bg-brand/35" style={{ animationDelay: `${i * 0.25}s` }} />
            <span className="h-3.5 animate-breathe rounded-full bg-elevated" style={{ width: `${w}%`, animationDelay: `${i * 0.25}s` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Ready({ result, onRegenerate }: { result: Result; onRegenerate: () => void }) {
  const { quiz, notice } = result;
  const [saved, setSaved] = useState(quiz.saved);
  const [saving, setSaving] = useState(false);
  const adaptive = quiz.difficulty === "adaptive";
  return (
    <div className="panel-lit animate-rise p-6 sm:p-8">
      <div className="flex flex-wrap gap-2">
        {quiz.source === "ai" ? <Tag tone="signal" icon={Sparkles}>Written by Claude</Tag> : <Tag icon={BookOpenText}>Curated bank</Tag>}
        <Tag tone="brand">{DIFFICULTY_LABEL[quiz.difficulty]}</Tag>
      </div>
      <h2 className="display mt-5 text-3xl">{quiz.title}</h2>
      <p className="mt-3 text-muted-foreground">
        {quiz.length} questions{adaptive ? `, chosen live from a pool of ${quiz.poolSize}` : ""}. {quiz.timeLimit ? `${quiz.timeLimit} seconds each.` : "No time limit."}
      </p>
      <h3 className="mt-6 text-sm text-muted-foreground">Concepts covered</h3>
      <ul className="mt-2 flex flex-wrap gap-1.5">{quiz.concepts.map((c) => <li key={c}><Tag>{c}</Tag></li>)}</ul>
      {notice && <Notice icon={BookOpenText} tone="warn" className="mt-6">{notice}</Notice>}
      <div className="mt-8 grid gap-2.5">
        <StartQuizButton size="lg" quizId={quiz.id} mode={adaptive ? "adaptive" : "practice"} timed={quiz.timeLimit !== null}>
          {adaptive ? "Start adaptive quiz" : "Start practice"}
        </StartQuizButton>
        {!adaptive && <StartQuizButton size="lg" variant="outline" quizId={quiz.id} mode="exam">Take it as an exam</StartQuizButton>}
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            variant="outline" disabled={saving} aria-pressed={saved}
            onClick={async () => {
              setSaving(true);
              try {
                await api(`/quizzes/${quiz.id}/save`, { saved: !saved });
                setSaved(!saved);
                toast.success(saved ? "Removed from your saved quizzes." : "Saved. Find it in the Practice Arena.");
              } catch (e) {
                toast.error(messageOf(e));
              } finally {
                setSaving(false);
              }
            }}
          >
            {saved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />} {saved ? "Saved" : "Save"}
          </Button>
          <Button variant="outline" onClick={onRegenerate}><RefreshCw aria-hidden="true" /> Regenerate</Button>
        </div>
      </div>
    </div>
  );
}
