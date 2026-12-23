import type { Metadata } from "next";
import { Generator } from "@/components/quiz/generator";
import { PageHeader } from "@/components/common/ui";
import { hasAI } from "@/lib/env";

export const metadata: Metadata = { title: "AI Quiz Generator" };

export default async function GeneratePage({ searchParams }: PageProps<"/generate">) {
  const topic = (await searchParams).topic;
  const live = hasAI();
  return (
    <>
      <PageHeader title="Create a quiz">
        {live
          ? "Claude writes the questions, the server checks each one, and answers stay hidden until you commit."
          : "Pick a topic and a level. The answers stay on the server until you commit."}
      </PageHeader>
      <Generator live={live} initialTopic={typeof topic === "string" ? topic.slice(0, 120) : ""} />
    </>
  );
}
