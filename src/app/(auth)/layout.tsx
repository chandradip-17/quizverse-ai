import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Trace } from "@/components/brand/trace";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" aria-label="QuizVerse AI home" className="self-start"><Logo /></Link>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</main>
      </div>
      <aside className="relative hidden flex-col justify-center overflow-clip border-l border-line bg-surface/50 px-14 lg:flex" aria-label="About the adaptive engine">
        <div className="absolute inset-0 grid-lines [mask-image:radial-gradient(80%_70%_at_50%_50%,#000,transparent)]" aria-hidden="true" />
        <div className="absolute top-1/4 left-1/4 size-96 rounded-full bg-brand/18 blur-[130px]" aria-hidden="true" />
        <div className="relative max-w-xl">
          <Trace
            points={[
              { difficulty: "beginner", correct: true }, { difficulty: "beginner", correct: true }, { difficulty: "beginner", correct: true },
              { difficulty: "intermediate", correct: true }, { difficulty: "intermediate", correct: false }, { difficulty: "intermediate", correct: true },
              { difficulty: "intermediate", correct: true }, { difficulty: "intermediate", correct: true }, { difficulty: "advanced" },
            ]}
            total={12}
          />
          <p className="display mt-10 text-4xl">Every answer changes what comes next.</p>
          <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">
            Three right in a row takes you up a level. A miss brings the concept back until it sticks.
          </p>
        </div>
      </aside>
    </div>
  );
}
