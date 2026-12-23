import Link from "next/link";
import { BrainCircuit, CalendarCheck, GraduationCap, Keyboard, ListChecks, MessageCircleQuestion, Radio, ShieldCheck, Trophy } from "lucide-react";
import { PlayerAvatar } from "@/components/brand/avatar";
import { Logo } from "@/components/brand/logo";
import { MasteryBar, Tag } from "@/components/common/ui";
import { EngineLab } from "@/components/landing/engine-lab";
import { HeroPreview } from "@/components/landing/hero-preview";
import { Particles } from "@/components/landing/particles";
import { SiteNav } from "@/components/landing/site-nav";
import { EnterButton } from "@/components/layout/enter-button";
import { getCurrentUser } from "@/lib/auth/session";
import { SCORING } from "@/constants/config";

const STEPS = [
  ["Pick a topic", "Type anything, or start from ten curated topics. Choose a level or let the engine set it."],
  ["Answer", "Every answer updates a mastery score for one concept, not just a total at the end."],
  ["The engine reacts", "Difficulty moves, missed concepts come back in a new form, and you see why."],
  ["Follow the plan", "Your report names the weakest concept and starts the next practice in one click."],
] as const;

const STANDINGS = [
  { name: "You", avatar: "prism", score: 432, note: "+144" },
  { name: "Atlas", avatar: "orbit", score: 391, note: "+128", bot: true },
  { name: "Mira", avatar: "tide", score: 268, note: "0", bot: true },
];

const FEATURES = [
  [BrainCircuit, "Quizzes on any topic", "Claude writes them on the server, and every question is validated before you see it."],
  [MessageCircleQuestion, "A tutor for your mistakes", "Ask why an answer was wrong, for a simpler explanation, or for a memory trick."],
  [ListChecks, "Practice, exam and adaptive", "Hints and feedback while you learn, a strict clock when you test yourself."],
  [CalendarCheck, "Daily challenge", "One short adaptive quiz a day, the same topic for everyone, with bonus XP."],
  [Keyboard, "Built for the keyboard", "Press 1 to 4 to answer and Enter to continue. Every control is reachable."],
  [ShieldCheck, "Fair by design", "Scores, clocks and answer keys stay on the server until your answer is locked in."],
] as const;

export default async function Landing() {
  const signedIn = (await getCurrentUser()) !== null;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-elevated focus:px-4 focus:py-2">Skip to content</a>
      <SiteNav signedIn={signedIn} />
      <main id="main">
        <section className="relative overflow-clip">
          <div className="absolute inset-0 grid-lines [mask-image:radial-gradient(70%_80%_at_50%_20%,#000,transparent)]" aria-hidden="true" />
          <div className="absolute -top-48 left-[8%] size-[38rem] rounded-full bg-brand/20 blur-[140px]" aria-hidden="true" />
          <div className="absolute top-10 right-[-6%] size-[30rem] rounded-full bg-signal/10 blur-[140px]" aria-hidden="true" />
          <Particles />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pt-12 pb-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)] lg:gap-16 lg:pt-16 lg:pb-28">
            <div>
              <h1 className="display text-[clamp(2.6rem,5.1vw,4.6rem)]">Your <span className="whitespace-nowrap">AI-Powered</span> Quiz Arena</h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
                Turn any topic into an adaptive learning journey. Challenge friends, master concepts, and track your growth.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <EnterButton href="/generate" signedIn={signedIn} size="lg">Start Learning</EnterButton>
                <EnterButton href="/battle" signedIn={signedIn} size="lg" variant="outline">Join Battle</EnterButton>
              </div>
              <p className="mt-5 text-sm text-muted-foreground">No account needed. You start as a guest.</p>
            </div>
            <HeroPreview />
          </div>
        </section>

        <section id="how" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <h2 className="display max-w-2xl text-4xl sm:text-5xl">It learns what you don&apos;t know yet</h2>
          <ol className="mt-14 grid gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-0">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="lg:pr-8" style={{ "--step": `${(3 - i) * 2.25}rem` } as React.CSSProperties}>
                <div className="lg:pt-[var(--step)]">
                  <div className="flex items-center" aria-hidden="true">
                    <span className="num grid size-10 shrink-0 place-items-center rounded-full border border-signal/50 bg-signal/10 text-signal">{i + 1}</span>
                    <span className="ml-3 hidden h-px flex-1 bg-signal/30 lg:block" />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold tracking-tight">{title}</h3>
                  <p className="mt-2 max-w-xs leading-relaxed text-muted-foreground">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="engine" className="relative overflow-clip border-y border-line bg-surface/40">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20 lg:py-28">
            <div>
              <h2 className="display text-4xl sm:text-5xl">An engine you can argue with</h2>
              <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
                The next question is never a black box. Difficulty, mastery and question choice follow fixed rules, so the same answers always lead to the same path.
              </p>
              <dl className="mt-9 space-y-6">
                {[
                  ["Easy answers can't fake mastery", "Beginner questions top out at 40. Reaching 80 takes advanced work."],
                  ["Hints help, and count for less", "An assisted answer earns under half the mastery gain."],
                  ["Misses come back", "A missed concept returns after another question, worded differently."],
                ].map(([t, d]) => (
                  <div key={t}>
                    <dt className="font-medium">{t}</dt>
                    <dd className="mt-1 leading-relaxed text-muted-foreground">{d}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <EngineLab />
          </div>
        </section>

        <section id="battles" className="relative mx-auto max-w-7xl overflow-clip px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-20">
            <div className="panel order-2 overflow-hidden lg:order-1">
              <div className="flex items-center justify-between border-b border-line px-6 py-4">
                <p className="font-medium">After round 3</p>
                <Tag tone="neutral">Example match</Tag>
              </div>
              <ol>
                {STANDINGS.map((p, i) => (
                  <li key={p.name} className={`flex items-center gap-4 px-6 py-5 ${i ? "border-t border-line" : "bg-rival/8"}`}>
                    <span className="num w-5 text-lg text-muted-foreground">{i + 1}</span>
                    <PlayerAvatar id={p.avatar} className="size-11" />
                    <span className="flex min-w-0 items-center gap-2 text-lg font-medium">{p.name}{p.bot && <Tag>Bot</Tag>}</span>
                    <span className="num ml-auto text-sm text-muted-foreground">{p.note}</span>
                    <span className="num text-2xl">{p.score}</span>
                  </li>
                ))}
              </ol>
              <p className="border-t border-line px-6 py-4 text-sm leading-relaxed text-muted-foreground">
                A correct answer is worth {SCORING.base}, plus up to {SCORING.maxTimeBonus} for speed and up to {SCORING.maxStreakBonus} for a streak. Wrong answers score nothing.
              </p>
            </div>
            <div className="order-1 lg:order-2">
              <h2 className="display text-4xl sm:text-5xl">Same question, same second</h2>
              <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
                Create a room, share a six-character code, and play in step with up to eight people. The server runs the clock and checks every answer.
              </p>
              <ul className="mt-7 space-y-3 text-muted-foreground">
                <li className="flex gap-3"><Radio className="mt-0.5 size-5 shrink-0 text-rival" aria-hidden="true" /> Live scores after every round, and a podium at the end</li>
                <li className="flex gap-3"><Trophy className="mt-0.5 size-5 shrink-0 text-rival" aria-hidden="true" /> No one around? Play labelled bots, which never count towards rankings</li>
              </ul>
              <EnterButton href="/battle" signedIn={signedIn} size="lg" variant="outline" className="mt-9">Open the Battle Arena</EnterButton>
            </div>
          </div>
        </section>

        <section id="analytics" className="border-y border-line bg-surface/40">
          <div className="mx-auto grid max-w-7xl items-start gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:py-28">
            <div>
              <h2 className="display text-4xl sm:text-5xl">Know which concept to fix next</h2>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
                A topic score hides the problem. QuizVerse tracks each concept separately and quotes the numbers behind every recommendation.
              </p>
              <figure className="mt-9 border-l-2 border-signal pl-5">
                <blockquote className="max-w-md text-lg leading-relaxed">
                  You missed 3 of 4 questions, and mastery is 21. SQL joins is already at 74, so this is what holds Databases back.
                </blockquote>
                <figcaption className="mt-3 text-sm text-muted-foreground">Example recommendation for normalization</figcaption>
              </figure>
            </div>
            <div className="space-y-7 lg:pt-3">
              <MasteryBar concept="SQL joins" score={74} />
              <MasteryBar concept="Transactions" score={58} />
              <MasteryBar concept="Indexing" score={46} />
              <MasteryBar concept="Normalization" score={21} />
              <p className="text-sm text-muted-foreground">Example data. Your own chart starts empty and fills as you answer.</p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <h2 className="display max-w-xl text-4xl sm:text-5xl">Everything a study session needs</h2>
          <ul className="mt-14 grid gap-x-12 gap-y-11 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([Icon, title, body]) => (
              <li key={title}>
                <Icon className="size-6 text-brand-text" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="mt-4 text-lg font-semibold tracking-tight">{title}</h3>
                <p className="mt-1.5 max-w-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
          <div className="panel-lit relative overflow-clip px-7 py-16 sm:px-14 sm:py-20">
            <GraduationCap className="absolute -right-8 -bottom-12 size-72 text-white/[0.025]" strokeWidth={1} aria-hidden="true" />
            <h2 className="display relative max-w-2xl text-4xl sm:text-6xl">Learn. Adapt. Battle. Master.</h2>
            <p className="relative mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
              The demo opens with a labelled sample history, so you can see the engine and analytics at work straight away.
            </p>
            <div className="relative mt-9 flex flex-wrap gap-3">
              <EnterButton href="/dashboard" signedIn={signedIn} sample size="lg">{signedIn ? "Open dashboard" : "Try the demo"}</EnterButton>
              {!signedIn && <EnterButton href="/dashboard" signedIn={false} size="lg" variant="outline">Start with a blank profile</EnterButton>}
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-10 text-sm text-muted-foreground sm:px-8">
          <Logo />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <a href="#how" className="hover:text-foreground">How it works</a>
            <a href="#engine" className="hover:text-foreground">Adaptive engine</a>
            <a href="#battles" className="hover:text-foreground">Battles</a>
            <Link href="/login" className="hover:text-foreground">Log in</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
