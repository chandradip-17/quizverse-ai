import type { Metadata } from "next";
import { Check, Crown, Flag, Flame, Lock, Swords, Target, Zap, type LucideIcon } from "lucide-react";
import { cn } from "cn";
import { Meter, PageHeader, SectionTitle } from "@/components/common/ui";
import { LEVELS, XP } from "@/constants/config";
import { requireUserPage } from "@/lib/auth/session";
import { shortDate } from "@/lib/format";
import { levelForXp } from "@/lib/scoring/scoring";
import { getAchievements } from "@/services/learners";

export const metadata: Metadata = { title: "Achievements" };

const ICONS: Record<string, LucideIcon> = { flag: Flag, target: Target, flame: Flame, swords: Swords, zap: Zap, crown: Crown };

export default async function AchievementsPage() {
  const user = await requireUserPage();
  const items = await getAchievements(user);
  const done = items.filter((a) => a.unlockedAt !== null).length;
  const level = levelForXp(user.xp);
  return (
    <>
      <PageHeader title="Achievements">{done} of {items.length} unlocked. Each one is awarded once, by the server, from your stored results.</PageHeader>

      <section className="panel-lit mb-5 p-6 sm:p-8" aria-labelledby="levels">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="levels" className="display text-3xl">{level.name}</h2>
            <p className="mt-2 text-muted-foreground">Level {level.level}, <span className="num text-foreground">{user.xp}</span> XP{level.nextName && <>. {level.nextAt! - user.xp} more to reach {level.nextName}.</>}</p>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{XP.correct} XP per right answer, {XP.quizComplete} for finishing a quiz, {XP.dailyChallenge} for the daily challenge and {XP.battleWin} for winning a battle.</p>
        </div>
        <ol className="mt-9 grid grid-cols-3 gap-x-2 gap-y-6 sm:grid-cols-6">
          {LEVELS.map((l) => {
            const reached = user.xp >= l.xp;
            const now = l.level === level.level;
            return (
              <li key={l.level} aria-current={now ? "step" : undefined}>
                <Meter value={now ? level.progress * 100 : reached ? 100 : 0} label={`Level ${l.level} progress`} className="h-1.5" />
                <p className={cn("mt-3 text-sm font-medium", !reached && "text-muted-foreground")}>{l.name}</p>
                <p className="num mt-0.5 text-xs text-muted-foreground">{l.xp}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="panel p-6 sm:p-8">
        <SectionTitle>Badges</SectionTitle>
        <ul className="grid gap-x-12 md:grid-cols-2">
          {items.map((a) => {
            const Icon = ICONS[a.icon] ?? Flag;
            const got = a.unlockedAt !== null;
            const progress = Math.min(a.progress, a.target);
            return (
              <li key={a.id} className="flex items-center gap-5 border-t border-line py-5">
                <span className={cn("relative grid size-14 shrink-0 place-items-center rounded-2xl", got ? "bg-warn/14 text-warn" : "bg-elevated text-muted-foreground")}>
                  <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
                  {!got && <Lock className="absolute -right-1 -bottom-1 size-5 rounded-full bg-surface p-1" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-medium">{a.name}<span className="sr-only">{got ? "unlocked" : "locked"}</span></p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{a.condition}</p>
                  {got ? (
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-success-text"><Check className="size-4" aria-hidden="true" /> Unlocked {shortDate(a.unlockedAt!)}</p>
                  ) : (
                    <div className="mt-2.5 flex items-center gap-3">
                      <Meter value={progress} max={a.target} tone="var(--warn)" label={`${a.name} progress`} className="h-1.5 flex-1" />
                      <span className="num text-xs text-muted-foreground">{progress}/{a.target}</span>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
