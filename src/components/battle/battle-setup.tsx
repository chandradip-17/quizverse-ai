"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LogIn, Network, Swords } from "lucide-react";
import { Field, Notice } from "@/components/common/ui";
import { Segmented } from "@/components/common/segmented";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BATTLE, DIFFICULTY_LABEL, SCORING } from "@/constants/config";
import { TOPICS } from "@/constants/topics";
import { api, messageOf } from "@/lib/client-api";
import { roomCodeSchema, type CreateBattleInput } from "@/lib/validation/schemas";
import type { BattleView, QuizDifficulty } from "@/types";

export function BattleSetup({ initialTab, saved, localOnly }: { initialTab: "create" | "join"; saved: { id: string; title: string }[]; localOnly: boolean }) {
  const router = useRouter();
  const [source, setSource] = useState(`topic:${TOPICS[0].slug}`);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("intermediate");
  const [rounds, setRounds] = useState<CreateBattleInput["rounds"]>(5);
  const [secs, setSecs] = useState<CreateBattleInput["secondsPerRound"]>(20);
  const [bots, setBots] = useState(0);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [errors, setErrors] = useState<{ create?: string; join?: string }>({});
  const [pending, start] = useTransition();
  const loading = busy !== null || pending;

  async function go(kind: "create" | "join", task: () => Promise<BattleView>) {
    setBusy(kind);
    setErrors({});
    try {
      const v = await task();
      start(() => router.push(`/battle/${v.code}`));
    } catch (e) {
      setErrors({ [kind]: messageOf(e) });
    } finally {
      setBusy(null);
    }
  }
  const fromQuiz = source.startsWith("quiz:");

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <form
        className="panel-lit space-y-7 p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          const id = source.slice(source.indexOf(":") + 1);
          void go("create", () => api("/battles", {
            source: fromQuiz ? { kind: "quiz", quizId: id } : { kind: "topic", slug: id, difficulty },
            rounds, secondsPerRound: secs, bots,
          }));
        }}
      >
        <h2 className="text-xl font-semibold tracking-tight">Create a room</h2>
        <Field label="Questions from" htmlFor="source">
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger id="source" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Curated topics</SelectLabel>
                {TOPICS.map((t) => <SelectItem key={t.slug} value={`topic:${t.slug}`}>{t.topic}</SelectItem>)}
              </SelectGroup>
              {saved.length > 0 && (
                <SelectGroup>
                  <SelectLabel>Your saved quizzes</SelectLabel>
                  {saved.map((q) => <SelectItem key={q.id} value={`quiz:${q.id}`}>{q.title}</SelectItem>)}
                </SelectGroup>
              )}
            </SelectContent>
          </Select>
        </Field>
        {!fromQuiz && (
          <div className="space-y-2.5">
            <Label asChild><p>Difficulty</p></Label>
            <Segmented label="Difficulty" value={difficulty} onChange={setDifficulty}
              options={(["beginner", "intermediate", "advanced", "expert", "adaptive"] as const).map((d) => ({ value: d, label: d === "adaptive" ? "Mixed" : DIFFICULTY_LABEL[d] }))} />
          </div>
        )}
        <div className="grid gap-7 sm:grid-cols-2">
          <div className="space-y-2.5">
            <Label asChild><p>Rounds</p></Label>
            <Segmented label="Rounds" value={rounds} onChange={setRounds} options={BATTLE.roundOptions.map((n) => ({ value: n, label: String(n) }))} />
          </div>
          <div className="space-y-2.5">
            <Label asChild><p>Seconds per round</p></Label>
            <Segmented label="Seconds per round" value={secs} onChange={setSecs} options={BATTLE.secondsOptions.map((n) => ({ value: n, label: String(n) }))} />
          </div>
        </div>
        <div className="space-y-2.5">
          <Label asChild><p>Bots</p></Label>
          <Segmented label="Bots" value={bots} onChange={setBots} options={[0, 1, 2, 3].map((n) => ({ value: n, label: n ? String(n) : "None" }))} />
          <p className="text-sm text-muted-foreground">Simulated players, always labelled. You can change this in the lobby.</p>
        </div>
        {errors.create && <p role="alert" className="text-sm text-danger">{errors.create}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {busy === "create" ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Swords aria-hidden="true" />} Create battle room
        </Button>
      </form>

      <div className="space-y-5">
        <form
          noValidate
          className="panel p-6 sm:p-8"
          onSubmit={(e) => {
            e.preventDefault();
            const v = roomCodeSchema.safeParse(code);
            if (!v.success) return setErrors({ join: v.error.issues[0].message });
            void go("join", () => api(`/battles/${v.data}/join`, {}));
          }}
        >
          <h2 className="mb-6 text-xl font-semibold tracking-tight">Join a room</h2>
          <Field label="Room code" htmlFor="code" error={errors.join} hint="Six characters, from whoever created the room.">
            <Input
              id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
              autoFocus={initialTab === "join"} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="K7M2QX" aria-invalid={!!errors.join}
              className="num h-16 text-center text-3xl tracking-[0.18em] md:text-3xl"
            />
          </Field>
          <Button type="submit" size="lg" variant="outline" className="mt-5 w-full" disabled={loading || code.length === 0}>
            {busy === "join" ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <LogIn aria-hidden="true" />} Join battle
          </Button>
        </form>
        <section className="px-1 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-medium text-foreground">How points work</h2>
          <p className="mt-1.5">{SCORING.base} for a right answer, up to {SCORING.maxTimeBonus} for speed, and {SCORING.streakStep} more for each extra right answer in a row, up to {SCORING.maxStreakBonus}. Ties go to more right answers, then to faster ones.</p>
        </section>
        {localOnly && (
          <Notice icon={Network}><strong>Local multiplayer.</strong> Anyone who can open this server&apos;s address can join. To play against yourself, open a private window.</Notice>
        )}
      </div>
    </div>
  );
}
