import type { Metadata } from "next";
import { ProfileForm } from "@/components/gamification/profile-form";
import { PlayerAvatar } from "@/components/brand/avatar";
import { PageHeader } from "@/components/common/ui";
import { requireUserPage } from "@/lib/auth/session";
import { plural, shortDate } from "@/lib/format";
import { levelForXp, liveStreak, utcDate } from "@/lib/scoring/scoring";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUserPage();
  const level = levelForXp(user.xp);
  return (
    <>
      <PageHeader title="Profile">Your name and avatar are shown to people you battle. Everything else is only for you.</PageHeader>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section className="panel-lit p-6 sm:p-8" aria-label="Summary">
          <PlayerAvatar id={user.avatar} className="size-24" />
          <p className="display mt-6 text-3xl">{user.displayName}</p>
          <p className="mt-2 text-muted-foreground">{user.isGuest ? "Guest" : "Member"} since {shortDate(user.createdAt)}</p>
          <dl className="mt-8 space-y-4 border-t border-line pt-6 text-sm">
            {[["Level", `${level.level}, ${level.name}`], ["XP", String(user.xp)], ["Current streak", plural(liveStreak(user, utcDate(new Date().getTime())), "day")], ["Best streak", plural(user.bestStreak, "day")]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
            ))}
          </dl>
        </section>
        <ProfileForm initial={{ displayName: user.displayName, avatar: user.avatar as never, preferredTopics: user.preferredTopics, learningGoal: user.learningGoal, dailyGoal: user.dailyGoal }} />
      </div>
    </>
  );
}
