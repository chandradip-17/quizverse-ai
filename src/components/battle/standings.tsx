"use client";

import { motion } from "framer-motion";
import { Bot, Check, Flame, WifiOff } from "lucide-react";
import { cn } from "cn";
import { PlayerAvatar } from "@/components/brand/avatar";
import type { BattleView } from "@/types";

/** Rows slide to their new place when the order changes. */
export function Standings({ view }: { view: BattleView }) {
  const gained = new Map(view.reveal?.entries.map((e) => [e.playerId, e.basePoints + e.timeBonus + e.streakBonus]));
  return (
    <ol className="space-y-1">
      {view.players.map((p) => (
        <motion.li
          key={p.id} layout="position" transition={{ type: "spring", stiffness: 420, damping: 38 }}
          className={cn("flex items-center gap-3 rounded-xl px-2.5 py-2.5", p.isYou && "bg-brand/14", (p.left || !p.connected) && "opacity-50")}
        >
          <span className="num w-5 text-center text-muted-foreground">{p.rank}</span>
          <PlayerAvatar id={p.avatar} className="size-9" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate font-medium">{p.isYou ? "You" : p.name}</span>
              {p.isBot && <Bot className="size-4 shrink-0 text-muted-foreground" aria-label="Bot" />}
              {!p.left && !p.connected && <WifiOff className="size-4 shrink-0 text-warn" aria-label="Disconnected" />}
            </span>
            <span className="flex h-5 items-center gap-1 text-xs text-muted-foreground">
              {p.left ? "Left the match" : p.lockedIn ? <><Check className="size-3.5 text-success-text" aria-hidden="true" /> Locked in</> : p.streak > 1 ? <><Flame className="size-3.5 text-warn" aria-hidden="true" /> {p.streak} in a row</> : view.status === "active" ? "Thinking" : `${p.correctCount} right`}
            </span>
          </span>
          <span className="text-right">
            <span className="num block text-lg leading-6">{p.score}</span>
            {view.reveal && view.status !== "completed" && <span className={cn("num block text-xs leading-5", gained.get(p.id) ? "text-success-text" : "text-muted-foreground")}>+{gained.get(p.id) ?? 0}</span>}
          </span>
        </motion.li>
      ))}
    </ol>
  );
}
