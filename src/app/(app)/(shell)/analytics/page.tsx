import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, FlaskConical } from "lucide-react";
import { LazyAccuracyChart, LazyDifficultyChart, LazyResultDonut, LazyVolumeChart } from "@/components/analytics/lazy-charts";
import { LinkTabs } from "@/components/common/link-tabs";
import { EmptyState, MasteryBar, Notice, PageHeader, SectionTitle } from "@/components/common/ui";
import { RecommendationList } from "@/components/dashboard/recommendations";
import { SessionList } from "@/components/dashboard/session-list";
import { Button } from "@/components/ui/button";
import { ADAPTIVE } from "@/constants/config";
import { requireUserPage } from "@/lib/auth/session";
import { plural, seconds, shortDate } from "@/lib/format";
import { getAnalytics } from "@/services/learners";

export const metadata: Metadata = { title: "Learning Analytics" };

const RANGES = [7, 14, 30, 90];

export default async function AnalyticsPage({ searchParams }: PageProps<"/analytics">) {
  const user = await requireUserPage();
  const wanted = Number((await searchParams).days);
  const range = RANGES.includes(wanted) ? wanted : 14;
  const { analytics: a, streak } = await getAnalytics(user, range);

  if (a.answered === 0) {
    return (
      <>
        <PageHeader title="Learning Analytics">Every number here is calculated from answers you have given.</PageHeader>
        <div className="panel p-6 sm:p-10">
          <EmptyState icon={BarChart3} title="Nothing to analyze yet" action={<div className="flex flex-wrap gap-2"><Button asChild><Link href="/generate">Create a quiz</Link></Button><Button asChild variant="outline"><Link href="/practice">Browse topics</Link></Button></div>}>
            Finish one quiz to see accuracy, speed and concept mastery. We don&apos;t fill this page with made-up numbers.
          </EmptyState>
        </div>
      </>
    );
  }
  const inRange = a.timeline.reduce((n, d) => n + d.answered, 0);
  return (
    <div className="space-y-5">
      <PageHeader title="Learning Analytics" actions={<LinkTabs label="Date range" active={String(range)} items={RANGES.map((d) => ({ id: String(d), label: `${d} days`, href: `/analytics?days=${d}` }))} />}>
        Every number here is calculated from answers you have given. The range applies to the two daily charts.
      </PageHeader>
      {user.hasSampleData && (
        <Notice icon={FlaskConical} tone="signal"><strong>Includes sample history.</strong> These older sessions were generated for the demo by running the real engine. Reset them in <Link href="/settings#demo" className="text-brand-text hover:underline">Settings</Link>.</Notice>
      )}

      <dl className="panel grid grid-cols-2 md:grid-cols-4">
        {[
          ["Questions attempted", String(a.answered), `${plural(a.assistedAnswers, "answer")} used a hint`],
          ["Accuracy", `${a.accuracy}%`, `${a.correct} right, ${a.answered - a.correct} wrong`],
          ["Average response", seconds(a.avgResponseMs ?? 0), "per question"],
          ["Learning streak", plural(streak, "day"), `Best ${user.bestStreak}`],
        ].map(([k, v, n], i) => (
          <div key={k} className={`border-line p-5 sm:p-6 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t md:border-t-0" : ""} ${i === 2 ? "md:border-l" : ""}`}>
            <dt className="text-sm text-muted-foreground">{k}</dt>
            <dd className="mt-2 text-3xl font-semibold tracking-tight">{v}</dd>
            <dd className="mt-1 text-sm text-muted-foreground">{n}</dd>
          </div>
        ))}
      </dl>

      <section className="panel-lit p-6 sm:p-7">
        <SectionTitle hint="Chosen from your stored results. Each one starts with a click.">Recommended next steps</SectionTitle>
        {a.recommendations.length ? <RecommendationList items={a.recommendations} /> : <p className="text-muted-foreground">No weak spots right now. Try a new topic in the <Link href="/practice" className="text-brand-text hover:underline">Practice Arena</Link>.</p>}
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="panel p-6 sm:p-7">
          <SectionTitle hint="Share of answers that were right, per day.">Accuracy over time</SectionTitle>
          {inRange ? <LazyAccuracyChart data={a.timeline} /> : <p className="py-10 text-muted-foreground">No answers in the last {range} days.</p>}
        </section>
        <section className="panel p-6 sm:p-7">
          <SectionTitle hint="How much you practiced, per day.">Answers per day</SectionTitle>
          {inRange ? <LazyVolumeChart data={a.timeline} /> : <p className="py-10 text-muted-foreground">No answers in the last {range} days.</p>}
        </section>
        <section className="panel p-6 sm:p-7">
          <SectionTitle hint="All answers so far.">Right and wrong</SectionTitle>
          <LazyResultDonut correct={a.correct} answered={a.answered} />
        </section>
        <section className="panel p-6 sm:p-7">
          <SectionTitle hint="Accuracy at each level.">Difficulty performance</SectionTitle>
          <LazyDifficultyChart data={a.difficulties} />
        </section>
      </div>

      <section className="panel p-6 sm:p-7">
        <SectionTitle hint={`Red is below ${ADAPTIVE.weakBelow}, amber is below ${ADAPTIVE.strongAt}, green is strong.`}>Concept mastery</SectionTitle>
        <div className="grid gap-x-12 gap-y-9 pt-2 lg:grid-cols-2">
          {a.topics.map((t) => (
            <div key={t.topic}>
              <h3 className="mb-4 flex items-baseline justify-between gap-3 border-b border-line pb-2.5">
                <span className="font-medium">{t.topic}</span>
                <span className="text-sm text-muted-foreground"><span className="num">{t.mastery}</span> average, {t.accuracy}% right</span>
              </h3>
              <div className="space-y-5">
                {a.concepts.filter((c) => c.topic === t.topic).map((c) => (
                  <MasteryBar key={c.concept} concept={c.concept} score={c.score} note={`${plural(c.attempts, "answer")}, ${c.accuracy}% right, ${seconds(c.avgMs)} on average. Last on ${shortDate(c.lastPracticedAt)}.`} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel p-6 sm:p-7">
        <SectionTitle>Recent sessions</SectionTitle>
        <SessionList items={a.recent} />
      </section>
    </div>
  );
}
