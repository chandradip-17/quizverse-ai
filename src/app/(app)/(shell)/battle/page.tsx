import type { Metadata } from "next";
import { BattleSetup } from "@/components/battle/battle-setup";
import { PageHeader } from "@/components/common/ui";
import { requireUserPage } from "@/lib/auth/session";
import { hasDatabase } from "@/lib/env";
import { getPractice } from "@/services/learners";

export const metadata: Metadata = { title: "Battle Arena" };

export default async function BattlePage({ searchParams }: PageProps<"/battle">) {
  const user = await requireUserPage();
  const [{ tab }, { saved }] = await Promise.all([searchParams, getPractice(user)]);
  return (
    <>
      <PageHeader title="Battle Arena">Everyone gets the same question at the same moment. The server keeps the clock and the score.</PageHeader>
      <BattleSetup
        initialTab={tab === "join" ? "join" : "create"}
        saved={saved.filter((q) => q.poolSize >= 5).map((q) => ({ id: q.id, title: q.title }))}
        localOnly={!hasDatabase()}
      />
    </>
  );
}
