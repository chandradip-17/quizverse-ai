import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Trace } from "@/components/brand/trace";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-5 py-16">
      <Link href="/" aria-label="QuizVerse AI home"><Logo /></Link>
      <h1 className="display mt-12 text-5xl">Wrong answer. This page doesn&apos;t exist.</h1>
      <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
        The link may be old, or the quiz or room may belong to someone else.
      </p>
      <Trace labels={false} total={8} points={[{ difficulty: "intermediate", correct: true }, { difficulty: "intermediate", correct: true }, { difficulty: "intermediate", correct: false }]} className="mt-10" />
      <div className="mt-10 flex flex-wrap gap-3">
        <Button asChild size="lg"><Link href="/dashboard">Go to dashboard</Link></Button>
        <Button asChild size="lg" variant="outline"><Link href="/practice">Browse topics</Link></Button>
      </div>
    </main>
  );
}
