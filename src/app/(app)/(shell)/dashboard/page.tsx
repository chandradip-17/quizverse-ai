import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck, CheckCheck, Clock3, Compass, Dumbbell, LogIn, Sparkles, Swords, Target } from "lucide-react";
import { LazyAccuracyChart } from "@/components/analytics/lazy-charts";
import { EmptyState, MasteryBar, Meter, SectionTitle, Tag } from "@/components/common/ui";
import { RecommendationList } from "@/components/dashboard/recommendations";
import { SessionList } from "@/components/dashboard/session-list";
import { StartQuizButton } from "@/components/quiz/start-quiz-button";
import { TutorButton } from "@/components/tutor/tutor-button";
import { Button } from "@/components/ui/button";
import { XP } from "@/constants/config";
import { requireUserPage } from "@/lib/auth/session";
import { plural } from "@/lib/format";
import { getDashboard } from "@/services/learners";

export const metadata: Metadata = { title: "Overview" };

const ACTIONS = [
  { href: "/generate", label: "Generate AI quiz", icon: Sparkles, tone: "text-brand-text bg-brand/15" },
  { href: "/practice", label: "Start practice", icon: Dumbbell, tone: "text-signal bg-signal/12" },
  { href: "/battle", label: "Create battle room", icon: Swords, tone: "text-rival bg-rival/12" },
  { href: "/battle?tab=join", label: "Join battle room", icon: LogIn, tone: "text-rival bg-rival/12" },
];

export default async function DashboardPage() {
  const user = await requireUserPage();
  const d = await getDashboard(user);
  const { analytics: a, level, daily } = d;
  const goalLeft = Math.max(0, user.dailyGoal - a.answeredToday);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <section className="panel-lit flex flex-col p-6 sm:p-8" aria-labelledby="hello">
          <h1 id="hello" className="display text-3xl sm:text-[2.6rem]">
            {d.isNew ? "Welcome" : "Welcome back"}, {user.displayName}
          </h1>
          <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">
            {d.isNew
              ? "Answer a first quiz and the engine starts building your map of strong and weak concepts."
              : goalLeft > 0
                ? `${plural(goalLeft, "question")} to go to reach today's goal.`
                : "You reached today's goal. Anything more is a bonus."}
          </p>
          <div className="mt-auto grid gap-x-12 gap-y-6 pt-9 sm:grid-cols-2">
            <div>
              <p className="flex items-baseline justify-between text-sm">
                <span className="font-medium">Level {level.level}, {level.name}</span>
                <span className="text-muted-foreground"><span className="num text-foreground">{user.xp}</span>{level.nextAt ? <> of <span className="num">{level.nextAt}</span></> : null} XP</span>
              </p>
              <Meter value={level.progress * 100} label="Progress to the next level" className="mt-3" />
              <p className="mt-2 text-sm text-muted-foreground">
                {level.nextName ? `${level.nextAt! - user.xp} XP to ${level.nextName}` : "You reached the highest level"}
              </p>
            </div>
            <div>
              <p className="flex items-baseline justify-between text-sm">
                <span className="font-medium">Daily goal</span>
                <span className="text-muted-foreground"><span className="num text-foreground">{a.answeredToday}</span> of <span className="num">{user.dailyGoal}</span></span>
              </p>
              <Meter value={a.answeredToday} max={user.dailyGoal} tone="var(--signal)" label="Questions answered today" className="mt-3" />
              <p className="mt-2 text-sm text-muted-foreground">{d.xpToday > 0 ? `${d.xpToday} XP earned today` : "Questions answered today"}</p>
            </div>
          </div>
        </section>

        <section className="panel flex flex-col p-6 sm:p-7" aria-labelledby="daily">
          <div className="flex items-center justify-between">
            <h2 id="daily" className="text-sm text-muted-foreground">Daily challenge</h2>
            {daily.done ? <Tag tone="success" icon={CheckCheck}>Done today</Tag> : <Tag tone="warn">+{XP.dailyChallenge} XP</Tag>}
          </div>
          <p className="mt-4 text-2xl font-semibold tracking-tight">{daily.topic}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{daily.blurb}.</p>
          <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div className="flex items-center gap-2"><Target className="size-4 text-muted-foreground" aria-hidden="true" /><dt className="sr-only">Difficulty</dt><dd>Adaptive</dd></div>
            <div className="flex items-center gap-2"><CalendarCheck className="size-4 text-muted-foreground" aria-hidden="true" /><dt className="sr-only">Length</dt><dd>{daily.length} questions</dd></div>
            <div className="flex items-center gap-2"><Clock3 className="size-4 text-muted-foreground" aria-hidden="true" /><dt className="sr-only">Time</dt><dd>About {daily.minutes} min</dd></div>
          </dl>
          <div className="mt-auto pt-6">
            <StartQuizButton daily variant={daily.done ? "outline" : "default"} className="w-full">{daily.done ? "Play again, no bonus" : "Start challenge"}</StartQuizButton>
          </div>
        </section>
      </div>

      <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ACTIONS.map(({ href, label, icon: Icon, tone }) => (
          <Link key={href} href={href} className="panel lift group flex items-center gap-3.5 p-4 sm:p-5">
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="size-5" aria-hidden="true" /></span>
            <span className="text-sm leading-snug font-medium sm:text-[0.95rem]">{label}</span>
          </Link>
        ))}
      </nav>

      <dl className="panel grid grid-cols-2 lg:grid-cols-4">
        {[
          ["Overall accuracy", a.accuracy === null ? "–" : `${a.accuracy}%`, a.accuracy === null ? "No answers yet" : `${a.correct} of ${a.answered} right`],
          ["Questions answered", String(a.answered), plural(a.completedSessions, "finished quiz").replace("quizs", "quizzes")],
          ["Current streak", plural(d.streak, "day"), `Best ${user.bestStreak}`],
          ["Mastery score", a.masteryScore === null ? "–" : String(a.masteryScore), a.concepts.length ? `Average of ${plural(a.concepts.length, "concept")}` : "No concepts measured yet"],
        ].map(([label, value, note], i) => (
          <div key={label} className={`border-line p-5 sm:p-6 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-2 text-3xl font-semibold tracking-tight">{value}</dd>
            <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="panel p-6 sm:p-7">
          <SectionTitle hint="Each suggestion quotes the results behind it.">{d.isNew ? "Good places to start" : "Recommended practice"}</SectionTitle>
          <RecommendationList items={d.recommendations} />
        </section>
        <section className="panel p-6 sm:p-7">
          <SectionTitle hint="Mastery from 0 to 100 for each concept.">Strong and weak areas</SectionTitle>
          {a.concepts.length === 0 ? (
            <EmptyState icon={Compass} title="Nothing measured yet">Your strongest and weakest concepts appear after your first answers.</EmptyState>
          ) : (
            <div className="space-y-5">
              {a.strongest.slice(0, 2).map((c) => <MasteryBar key={`s${c.topic}${c.concept}`} concept={c.concept} topic={c.topic} score={c.score} />)}
              {a.weakest.filter((c) => !a.strongest.slice(0, 2).includes(c)).slice(0, 3).map((c) => <MasteryBar key={`w${c.topic}${c.concept}`} concept={c.concept} topic={c.topic} score={c.score} />)}
              {a.weakest[0] && (
                <TutorButton
                  size="sm"
                  subject={{
                    context: { kind: "concept", topic: a.weakest[0].topic, concept: a.weakest[0].concept },
                    title: a.weakest[0].concept,
                    about: `Mastery ${a.weakest[0].score} after ${plural(a.weakest[0].attempts, "answer")}.`,
                    practice: { topic: a.weakest[0].topic, concept: a.weakest[0].concept },
                  }}
                >
                  Ask the tutor about {a.weakest[0].concept}
                </TutorButton>
              )}
            </div>
          )}
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="panel p-6 sm:p-7">
          <SectionTitle hint="Share of answers that were right, last 14 days." action={<Button asChild variant="ghost" size="sm"><Link href="/analytics">All analytics <ArrowRight aria-hidden="true" /></Link></Button>}>Accuracy over time</SectionTitle>
          {a.answered === 0 ? (
            <EmptyState icon={Target} title="No answers yet">This chart draws itself from your first quiz onwards.</EmptyState>
          ) : (
            <LazyAccuracyChart data={a.timeline} />
          )}
        </section>
        <section className="panel p-6 sm:p-7">
          <SectionTitle>Topic performance</SectionTitle>
          {a.topics.length === 0 ? (
            <EmptyState icon={Compass} title="No topics yet" action={<Button asChild variant="outline" size="sm"><Link href="/practice">Browse topics</Link></Button>}>Pick any topic to begin.</EmptyState>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr><th scope="col" className="pb-3 font-normal">Topic</th><th scope="col" className="pb-3 text-right font-normal">Accuracy</th><th scope="col" className="pb-3 pl-4 text-right font-normal">Mastery</th></tr>
              </thead>
              <tbody>
                {a.topics.slice(0, 5).map((t) => (
                  <tr key={t.topic} className="border-t border-line">
                    <th scope="row" className="py-3 pr-3 text-left font-medium">{t.topic}</th>
                    <td className="num py-3 text-right">{t.accuracy}%</td>
                    <td className="num py-3 pl-4 text-right">{t.mastery}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <section className="panel p-6 sm:p-7">
        <SectionTitle>Recent quizzes</SectionTitle>
        <SessionList items={a.recent.slice(0, 5)} />
      </section>
    </div>
  );
}
