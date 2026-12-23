"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Check, Clock3, Copy, Crown, Link2, LoaderCircle, LogOut, Minus, Plus, Swords, TriangleAlert, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { PlayerAvatar } from "@/components/brand/avatar";
import { Standings } from "@/components/battle/standings";
import { Podium } from "@/components/battle/podium";
import { Notice, Tag } from "@/components/common/ui";
import { OptionCard, type OptionState } from "@/components/quiz/option-card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BATTLE, DIFFICULTY_LABEL, SCORING } from "@/constants/config";
import { useBattle } from "@/hooks/use-battle";
import { useNow } from "@/hooks/use-now";
import { api } from "@/lib/client-api";
import { clock } from "@/lib/format";
import type { BattleView } from "@/types";

type Room = ReturnType<typeof useBattle>;
const levelName = (v: BattleView) => (v.difficulty === "adaptive" ? "Mixed levels" : DIFFICULTY_LABEL[v.difficulty]);

export function BattleRoomScreen({ initial, realtime }: { initial: BattleView; realtime: "supabase" | "local" }) {
  const room = useBattle(initial, realtime);
  const { view, online, error } = room;
  const router = useRouter();
  const [exiting, setExiting] = useState(false);
  const over = view.status === "completed" || view.status === "cancelled";
  const playing = view.status === "active" || view.status === "round_results";

  async function leave() {
    if (view.joined && !over) await api(`/battles/${view.code}/leave`, {}).catch(() => {});
    router.push("/battle");
  }

  return (
    <>
      <header className="flex items-center gap-4">
        <Button variant="ghost" size="icon-sm" className="-ml-2 text-muted-foreground" aria-label="Leave room" onClick={() => (view.joined && !over ? setExiting(true) : void leave())}>
          <LogOut className="rotate-180" />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{view.title}</p>
          <p className="text-sm text-pretty text-muted-foreground">
            {playing ? <>Round <span className="num text-foreground">{view.round + 1}</span> of {view.totalRounds}</> : <>{view.totalRounds} rounds, {view.secondsPerRound} seconds each, {levelName(view)}</>}
          </p>
        </div>
        {view.hasBots && <Tag icon={Bot}>With bots</Tag>}
      </header>

      {!online && (
        <div role="status" className="mt-4"><Notice icon={WifiOff} tone="warn"><strong>Reconnecting.</strong> Your score is safe on the server.</Notice></div>
      )}
      {error && (
        <div role="alert" className="mt-4"><Notice icon={TriangleAlert} tone="danger">{error}</Notice></div>
      )}

      <main className="flex flex-1 flex-col pt-6 sm:pt-8">
        {view.status === "waiting" && (view.joined ? <Lobby room={room} /> : <JoinScreen room={room} />)}
        {playing && (view.joined ? <Match room={room} /> : <Outside text="This match has already started, so new players can't join it." />)}
        {view.status === "completed" && <Podium view={view} />}
        {view.status === "cancelled" && <Outside title="This room is closed" text={view.cancelReason ?? "The match was cancelled."} />}
      </main>

      <Dialog open={exiting} onOpenChange={setExiting}>
        <DialogContent className="p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl">Leave this battle?</DialogTitle>
            <DialogDescription className="leading-relaxed">
              {playing
                ? "The match continues without you. You can come back with the same code while it is running, and you keep your score."
                : view.youAreHost && view.players.filter((p) => !p.isBot && !p.left).length > 1
                  ? "Another player becomes the host."
                  : view.youAreHost ? "You are the only person here, so the room will close." : "You can rejoin with the same code before the match starts."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 border-0 bg-transparent p-0">
            <Button variant="outline" onClick={leave}>Leave</Button>
            <DialogClose asChild><Button>Stay</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Outside({ title = "Match in progress", text }: { title?: string; text: string }) {
  return (
    <div className="my-auto max-w-lg">
      <h1 className="display text-4xl">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{text}</p>
      <Button asChild size="lg" className="mt-8"><Link href="/battle">Open the Battle Arena</Link></Button>
    </div>
  );
}

function JoinScreen({ room: { view, busy, act } }: { room: Room }) {
  const host = view.players.find((p) => p.isHost);
  const present = view.players.filter((p) => !p.left);
  return (
    <div className="my-auto max-w-lg">
      <h1 className="display text-4xl sm:text-5xl">{host?.name ?? "Someone"} invited you to battle</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{view.title}. {present.length} of {BATTLE.maxPlayers} places taken.</p>
      <Button size="lg" className="mt-8" disabled={busy !== null || present.length >= BATTLE.maxPlayers} onClick={() => act("/join")}>
        {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />} {present.length >= BATTLE.maxPlayers ? "Room is full" : "Join this room"}
      </Button>
    </div>
  );
}

/* --------------------------------------------------------------- lobby */

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied.`);
  } catch {
    toast.error("Your browser blocked copying. Select the code and copy it by hand.");
  }
}

function Lobby({ room: { view, busy, act } }: { room: Room }) {
  const me = view.players.find((p) => p.isYou)!;
  // Host first, then people, then bots. The server's order is by score.
  const seat = (p: BattleView["players"][number]) => (p.isHost ? 0 : p.isBot ? 2 : 1);
  const present = view.players.filter((p) => !p.left).sort((a, b) => seat(a) - seat(b));
  const bots = present.filter((p) => p.isBot).length;
  const waitingOn = present.filter((p) => !p.isBot && !p.isHost && !p.ready);
  const blocked = present.length < 2 ? "Invite someone or add a bot to start." : waitingOn.length ? `Waiting for ${waitingOn.map((p) => p.name).join(", ")} to get ready.` : null;
  const spare = Math.max(0, Math.min(4, BATTLE.maxPlayers) - present.length);
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section className="panel p-6 sm:p-8" aria-labelledby="players">
        <div className="flex items-baseline justify-between">
          <h1 id="players" className="display text-3xl">Lobby</h1>
          <p className="text-sm text-muted-foreground"><span className="num text-foreground">{present.length}</span> of {BATTLE.maxPlayers} players</p>
        </div>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2" aria-live="polite">
          <AnimatePresence initial={false}>
            {present.map((p) => (
              <motion.li
                key={p.id} layout="position"
                initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.25 }}
                className={cn("flex items-center gap-3.5 rounded-2xl border p-4 transition-colors", p.ready ? "border-success/45 bg-success/7" : "border-line-strong bg-white/[0.02]", !p.connected && "opacity-55")}
              >
                <PlayerAvatar id={p.avatar} className="size-12" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-medium">
                    <span className="truncate">{p.name}</span>
                    {p.isHost && <Crown className="size-4 shrink-0 text-warn" aria-label="Host" />}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{p.isBot ? "Simulated" : p.connected ? `${p.isYou ? "You, level" : "Level"} ${p.level}` : "Disconnected"}</p>
                </div>
                {p.isBot ? <Tag icon={Bot}>Bot</Tag> : <span className={cn("text-sm", p.ready ? "text-success-text" : "text-muted-foreground")}>{p.ready ? "Ready" : "Not ready"}</span>}
              </motion.li>
            ))}
          </AnimatePresence>
          {Array.from({ length: spare }, (_, i) => (
            <li key={`empty-${i}`} className="flex min-h-20 items-center rounded-2xl border border-dashed border-line-strong px-5 text-sm text-muted-foreground">Open place</li>
          ))}
        </ul>
        {view.youAreHost && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
            <div>
              <p className="font-medium">Bots</p>
              <p className="text-sm text-muted-foreground">Simulated opponents. Matches need two people to count for rankings.</p>
            </div>
            <div className="flex items-center gap-3">
              <Button size="icon" variant="outline" aria-label="Remove a bot" disabled={bots === 0 || busy !== null} onClick={() => act("/bots", { count: bots - 1 })}><Minus /></Button>
              <span className="num w-5 text-center text-lg" aria-label={`${bots} bots`}>{bots}</span>
              <Button size="icon" variant="outline" aria-label="Add a bot" disabled={bots >= BATTLE.maxBots || present.length >= BATTLE.maxPlayers || busy !== null} onClick={() => act("/bots", { count: bots + 1 })}><Plus /></Button>
            </div>
          </div>
        )}
      </section>

      <aside className="space-y-5 lg:sticky lg:top-6">
        <section className="panel-lit p-6 sm:p-7" aria-label="Invite">
          <h2 className="text-sm text-muted-foreground">Room code</h2>
          <p className="num mt-2 text-[2.6rem] leading-none font-medium tracking-[0.06em]" data-testid="room-code">{view.code}</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Button variant="outline" onClick={() => copy(view.code, "Code")}><Copy aria-hidden="true" /> Copy code</Button>
            <Button variant="outline" onClick={() => copy(location.href, "Link")}><Link2 aria-hidden="true" /> Copy link</Button>
          </div>
          <div className="mt-6 border-t border-line pt-6">
            {view.youAreHost ? (
              <>
                <Button size="lg" className="w-full" disabled={!!blocked || busy !== null} onClick={() => act("/start")}>
                  {busy === "/start" ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Swords aria-hidden="true" />} Start battle
                </Button>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{blocked ?? "Everyone is ready."}</p>
              </>
            ) : (
              <>
                <Button size="lg" className="w-full" variant={me.ready ? "outline" : "default"} disabled={busy !== null} onClick={() => act("/ready", { ready: !me.ready })}>
                  {me.ready ? "Not ready yet" : <><Check aria-hidden="true" /> I&apos;m ready</>}
                </Button>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{me.ready ? "Waiting for the host to start." : "The host can start once everyone is ready."}</p>
              </>
            )}
          </div>
        </section>
        <section className="px-1 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-medium text-foreground">Scoring</h2>
          <p className="mt-1.5">Right answers earn {SCORING.base} points, up to {SCORING.maxTimeBonus} more for speed, and up to {SCORING.maxStreakBonus} more for a streak. Wrong answers score zero. Your first tap locks in.</p>
        </section>
      </aside>
    </div>
  );
}

/* --------------------------------------------------------------- match */

function Match({ room }: { room: Room }) {
  const { view, offset, busy, act } = room;
  const [pick, setPick] = useState<{ round: number; index: number } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const now = useNow(100);
  const server = now !== null && offset !== null ? now + offset : view.serverNow;
  const results = view.status === "round_results";
  const q = view.question;
  const chosen = view.yourAnswer ?? (pick?.round === view.round ? pick.index : null);
  const open = view.status === "active" && !!q && chosen === null;
  const left = Math.max(0, (view.roundEndsAt ?? 0) - server);
  const starting = view.status === "active" && !q;
  const present = view.players.filter((p) => !p.left);

  useEffect(() => { if (q && !results) heading.current?.focus({ preventScroll: true }); }, [q, results]);

  const choose = (index: number) => {
    if (!open || busy) return;
    setPick({ round: view.round, index });
    // If it was refused, unlock so the player can see what the server recorded.
    void act("/answer", { round: view.round, selectedIndex: index }).then((v) => { if (!v) setPick(null); });
  };
  const latest = useRef(choose);
  useEffect(() => { latest.current = choose; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && n <= (view.question?.options.length ?? 0)) latest.current(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view.question]);

  if (starting) {
    const count = Math.max(1, Math.min(3, Math.ceil(((view.roundStartsAt ?? 0) - server) / 1000 - 0.2)));
    return (
      <div className="my-auto grid place-items-center py-10 text-center" role="status">
        <p className="text-lg text-muted-foreground">{view.round === 0 ? "Get ready" : `Round ${view.round + 1}`}</p>
        {view.round === 0 && (
          <AnimatePresence mode="popLayout">
            <motion.p key={count} initial={{ opacity: 0, scale: 1.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.3 }} className="display mt-4 text-[11rem] leading-none text-rival">
              {count}
            </motion.p>
          </AnimatePresence>
        )}
      </div>
    );
  }

  const state = (i: number): OptionState => {
    if (!view.reveal) return chosen === i ? "selected" : chosen === null ? "idle" : "faded";
    if (i === view.reveal.correctAnswerIndex) return "right";
    return i === chosen ? "wrong" : "faded";
  };
  const mine = view.reveal?.entries.find((e) => view.players.find((p) => p.isYou)?.id === e.playerId);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
      <section className="panel-lit p-5 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <Tag tone="rival">{q?.concept}</Tag>
          {results ? (
            <p className="text-sm text-muted-foreground" role="timer">{view.round + 1 === view.totalRounds ? "Podium" : "Next round"} in <span className="num text-foreground">{Math.ceil(Math.max(0, (view.resultsEndAt ?? 0) - server) / 1000)}</span></p>
          ) : (
            <p className={cn("num flex items-center gap-2 text-2xl", left < 4000 && "text-danger")} role="timer" aria-label="Time left"><Clock3 className="size-5 text-muted-foreground" aria-hidden="true" />{clock(left)}</p>
          )}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-elevated" aria-hidden="true">
          <div className={cn("h-full origin-left rounded-full transition-transform duration-100 ease-linear", left < 4000 && !results ? "bg-danger" : "bg-rival")} style={{ transform: `scaleX(${results ? 0 : Math.min(1, left / (view.secondsPerRound * 1000))})` }} />
        </div>
        <h1 ref={heading} tabIndex={-1} className="mt-6 text-2xl leading-snug font-semibold tracking-tight text-pretty outline-none sm:text-[1.7rem]">{q?.question}</h1>
        <div role="radiogroup" aria-label="Answers" className="mt-6 grid gap-3">
          {q?.options.map((o, i) => (
            <OptionCard key={`${view.round}-${i}`} index={i} text={o} tone="rival" state={state(i)} disabled={!open} onSelect={() => choose(i)} />
          ))}
        </div>
        <div className="mt-5 min-h-12" aria-live="polite">
          {view.reveal ? (
            <div className="animate-rise">
              <p className={cn("text-lg font-semibold", mine?.correct ? "text-success-text" : "text-danger")}>
                {mine?.correct ? `+${mine.basePoints + mine.timeBonus + mine.streakBonus}` : chosen === null ? "No answer this round" : "Not this time"}
                {mine?.correct && <span className="ml-3 text-sm font-normal text-muted-foreground">{mine.basePoints} correct, {mine.timeBonus} speed, {mine.streakBonus} streak</span>}
              </p>
              <p className="mt-2 leading-relaxed text-muted-foreground">{view.reveal.explanation}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{chosen !== null ? "Locked in. Waiting for the others." : "Tap an answer or press its number. Your first choice counts."}</p>
          )}
        </div>
      </section>

      <aside className="panel p-4 sm:p-5" aria-label="Scores">
        <div className="flex items-center justify-between px-2 pb-3">
          <h2 className="font-medium">{results ? `After round ${view.round + 1}` : "Scores"}</h2>
          {!results && <p className="text-sm text-muted-foreground"><span className="num text-foreground">{present.filter((p) => p.lockedIn).length}</span> of {present.length} locked in</p>}
        </div>
        <Standings view={view} />
        {results && view.youAreHost && (
          <Button variant="outline" className="mt-4 w-full" disabled={busy !== null} onClick={() => act("/advance")}>{view.round + 1 === view.totalRounds ? "Show the podium" : "Next round now"}</Button>
        )}
      </aside>
    </div>
  );
}
