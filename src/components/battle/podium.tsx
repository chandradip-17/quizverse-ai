"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Bot, Crown } from "lucide-react";
import { cn } from "cn";
import { PlayerAvatar } from "@/components/brand/avatar";
import { Standings } from "@/components/battle/standings";
import { Notice } from "@/components/common/ui";
import { Button } from "@/components/ui/button";
import { XP } from "@/constants/config";
import type { BattlePlayerView, BattleView } from "@/types";

const COLORS = ["var(--brand)", "var(--signal)", "var(--rival)", "var(--warn)"];

/** Falls once and stops. Skipped entirely under reduced motion. */
function Confetti() {
  if (useReducedMotion()) return null;
  return (
    <div className="pointer-events-none fixed inset-0 overflow-clip" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <motion.span
          key={i} className="absolute top-0 h-3 w-1.5 rounded-[1px]" style={{ left: `${(i * 29) % 100}%`, background: COLORS[i % 4] }}
          initial={{ y: "-5vh", opacity: 1, rotate: 0 }} animate={{ y: "105vh", x: ((i * 53) % 120) - 60, rotate: 240 + ((i * 71) % 360), opacity: [1, 1, 0] }}
          transition={{ duration: 2.2 + ((i * 13) % 14) / 10, delay: ((i * 7) % 10) / 14, ease: "easeIn" }}
        />
      ))}
    </div>
  );
}

const HEIGHT = { 1: "h-40 sm:h-48", 2: "h-28 sm:h-32", 3: "h-20 sm:h-24" } as const;

function Step({ p, place }: { p?: BattlePlayerView; place: 1 | 2 | 3 }) {
  if (!p) return <div />;
  const winner = p.rank === 1;
  return (
    <motion.li initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 * (3 - place), ease: [0.22, 1, 0.36, 1] }} className="flex min-w-0 flex-col items-center">
      {winner && <Crown className="mb-2 size-7 text-warn" aria-label="Winner" />}
      <PlayerAvatar id={p.avatar} className={winner ? "size-20" : "size-14"} />
      <p className="mt-3 flex max-w-full items-center gap-1.5 font-medium"><span className="truncate">{p.isYou ? "You" : p.name}</span>{p.isBot && <Bot className="size-4 shrink-0 text-muted-foreground" aria-label="Bot" />}</p>
      <p className="num text-lg">{p.score}</p>
      <div className={cn("mt-3 grid w-full place-items-start justify-center rounded-t-2xl border border-b-0 pt-4", HEIGHT[place], winner ? "border-rival/50 bg-rival/14" : "border-line-strong bg-white/[0.03]")}>
        <span className={cn("display text-5xl", !winner && "text-muted-foreground")}>{p.rank}</span>
      </div>
    </motion.li>
  );
}

export function Podium({ view }: { view: BattleView }) {
  const [a, b, c] = view.players;
  const me = view.players.find((p) => p.isYou);
  const won = me?.rank === 1 && me.score > 0;
  const title = a.score === 0 ? "Nobody scored this time" : won ? (view.players.filter((p) => p.rank === 1).length > 1 ? "You share the win" : "You won the battle") : `${a.name} wins`;
  return (
    <>
      {won && <Confetti />}
      <h1 className="display text-center text-4xl sm:text-6xl">{title}</h1>
      <p className="mt-3 text-center text-muted-foreground">{view.title}, {view.totalRounds} rounds</p>
      <ol className="mx-auto mt-10 grid w-full max-w-xl grid-cols-3 items-end gap-3 border-b border-line-strong">
        <Step p={b} place={2} />
        <Step p={a} place={1} />
        <Step p={c} place={3} />
      </ol>
      <div className="mx-auto mt-8 w-full max-w-xl space-y-5">
        <section className="panel p-4" aria-label="Final standings"><Standings view={view} /></section>
        {me && (
          view.countsForRanking ? (
            <p className="text-center text-sm text-muted-foreground">You earned {me.correctCount * XP.correct + (won ? XP.battleWin : 0)} XP: {XP.correct} per right answer{won ? `, plus ${XP.battleWin} for the win` : ""}.</p>
          ) : (
            <Notice icon={Bot}>You earned {me.correctCount * XP.correct} XP for your right answers. <strong>This match doesn&apos;t count towards rankings,</strong> because the other players were bots.</Notice>
          )
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg"><Link href="/battle">Play another</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href="/leaderboard?board=battle">Battle leaderboard</Link></Button>
        </div>
      </div>
    </>
  );
}
