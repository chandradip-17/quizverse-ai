import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/app-shell";
import { requireUserPage } from "@/lib/auth/session";
import { levelForXp, liveStreak, utcDate } from "@/lib/scoring/scoring";

export default async function ShellLayout({ children }: { children: React.ReactNode }) {
  const [user, jar] = await Promise.all([requireUserPage(), cookies()]);
  const level = levelForXp(user.xp);
  return (
    <AppShell
      collapsed={jar.get("qv_sidebar")?.value === "collapsed"}
      user={{
        name: user.displayName,
        avatar: user.avatar,
        isGuest: user.isGuest,
        hasSample: user.hasSampleData,
        xp: user.xp,
        level: level.level,
        levelName: level.name,
        progress: level.progress,
        streak: liveStreak(user, utcDate(new Date().getTime())),
      }}
    >
      {children}
    </AppShell>
  );
}
