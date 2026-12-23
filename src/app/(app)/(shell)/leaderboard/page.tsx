import type { Metadata } from "next";
import Link from "next/link";
import { FlaskConical, Trophy, UserPlus } from "lucide-react";
import { cn } from "cn";
import { PlayerAvatar } from "@/components/brand/avatar";
import { LinkTabs } from "@/components/common/link-tabs";
import { EmptyState, Notice, PageHeader, Tag } from "@/components/common/ui";
import { Button } from "@/components/ui/button";
import { LEVELS } from "@/constants/config";
import { requireUserPage } from "@/lib/auth/session";
import { hasDatabase } from "@/lib/env";
import { getLeaderboard, type Board, type RankedRow } from "@/services/learners";

export const metadata: Metadata = { title: "Leaderboard" };

const BOARDS: { id: Board; label: string; rule: string; unit: string }[] = [
  { id: "global", label: "All time", rule: "Ranked by total XP. Ties share a place.", unit: "XP" },
  { id: "weekly", label: "This week", rule: "Ranked by XP earned in the last 7 days. Ties share a place.", unit: "XP" },
  { id: "battle", label: "Battles", rule: "Ranked by wins against other people. Matches against bots never count.", unit: "wins" },
];
const HEIGHT = ["h-32 sm:h-40", "h-24 sm:h-28", "h-16 sm:h-20"];
const levelName = (n: number) => LEVELS[n - 1].name;

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  const user = await requireUserPage();
  const wanted = (await searchParams).board;
  const board = BOARDS.find((b) => b.id === wanted) ?? BOARDS[0];
  const { rows, you, demo } = await getLeaderboard(user, board.id);
  const metric = (r: RankedRow) => (board.id === "battle" ? r.wins : r.periodXp);
  const top = rows.filter((r) => metric(r) > 0).slice(0, 3);
  const podium = top.length === 3 ? [top[1], top[0], top[2]] : [];
  return (
    <>
      <PageHeader title="Leaderboard" actions={<LinkTabs label="Leaderboards" active={board.id} items={BOARDS.map((b) => ({ id: b.id, label: b.label, href: `/leaderboard?board=${b.id}` }))} />}>{board.rule}</PageHeader>

      {demo && (
        <Notice icon={FlaskConical} tone="signal" className="mb-6">
          <strong>Demo data.</strong> The other players here are fictional. Your own row uses your stored XP{user.hasSampleData ? ", sample sessions included" : ""}. Guests never appear on the real leaderboard.
          {hasDatabase() && <> <Link href="/register" className="text-brand-text hover:underline">Create an account</Link> to be ranked.</>}
        </Notice>
      )}

      {rows.length === 0 ? (
        <div className="panel p-6 sm:p-8"><EmptyState icon={Trophy} title="No results yet" action={<Button asChild><Link href="/battle">Start a battle</Link></Button>}>Be the first name on this board.</EmptyState></div>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
          <section className="panel-lit p-6 sm:p-8 xl:sticky xl:top-24" aria-label="Top three">
            {podium.length === 3 ? (
              <ol className="grid grid-cols-3 items-end gap-3 border-b border-line-strong">
                {podium.map((p) => {
                  const place = top.indexOf(p);
                  return (
                    <li key={p.id} className="flex min-w-0 flex-col items-center text-center">
                      <PlayerAvatar id={p.avatar} className={place === 0 ? "size-20" : "size-14"} />
                      <p className="mt-3 w-full truncate font-medium">{p.isYou ? "You" : p.displayName}</p>
                      <p className="text-sm text-muted-foreground"><span className="num text-foreground">{metric(p)}</span> {board.unit}</p>
                      <div className={cn("mt-3 w-full rounded-t-2xl border border-b-0 pt-3", HEIGHT[place], place === 0 ? "border-brand/60 bg-brand/18" : "border-line-strong bg-white/[0.03]")}>
                        <span className={cn("display text-4xl", place > 0 && "text-muted-foreground")}>{p.rank}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <EmptyState icon={UserPlus} title="The podium needs three players">It fills up as more people score.</EmptyState>
            )}
            <div className="mt-6">
              <p className="text-sm text-muted-foreground">Your place</p>
              {you && metric(you) > 0 ? (
                <p className="mt-1 text-2xl font-semibold tracking-tight">{you.rank} <span className="text-base font-normal text-muted-foreground">of {rows.length}, with {metric(you)} {board.unit}</span></p>
              ) : (
                <p className="mt-1 leading-relaxed">{board.id === "battle" ? "Win a battle against another person to be ranked here." : "Finish a quiz to be ranked here."}</p>
              )}
            </div>
          </section>

          <section className="panel overflow-hidden" aria-label="Ranking">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr className="border-b border-line">
                  <th scope="col" className="w-20 min-w-16 py-4 pl-6 font-normal">Rank</th>
                  <th scope="col" className="py-4 font-normal">Player</th>
                  <th scope="col" className="hidden py-4 text-right font-normal sm:table-cell">Level</th>
                  <th scope="col" className={cn("py-4 text-right font-normal", board.id === "battle" ? "hidden sm:table-cell" : "pr-6 sm:pr-0")}>XP</th>
                  <th scope="col" className={cn("py-4 pr-6 text-right font-normal", board.id !== "battle" && "hidden sm:table-cell")}>Wins</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={cn("border-b border-line last:border-0", r.isYou && "bg-brand/14")} aria-current={r.isYou || undefined}>
                    <td className="num py-3.5 pl-6 text-base text-muted-foreground">{r.rank}</td>
                    <td className="w-full max-w-0 py-3.5 pr-3 sm:w-auto sm:max-w-none">
                      <span className="flex items-center gap-3">
                        <PlayerAvatar id={r.avatar} className="size-9" />
                        <span className="truncate font-medium">{r.displayName}</span>
                        {r.isYou ? <Tag tone="brand">You</Tag> : r.isDemo && <Tag className="hidden sm:inline-flex">Demo</Tag>}
                      </span>
                    </td>
                    <td className="hidden py-3.5 text-right text-muted-foreground sm:table-cell">{r.level}, {levelName(r.level)}</td>
                    <td className={cn("num py-3.5 pl-4 text-right text-base", board.id === "battle" ? "hidden sm:table-cell" : "pr-6 sm:pr-0")}>{board.id === "battle" ? r.xp : r.periodXp}</td>
                    <td className={cn("num py-3.5 pr-6 pl-4 text-right text-base", board.id !== "battle" && "hidden sm:table-cell")}>{r.wins}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </>
  );
}
