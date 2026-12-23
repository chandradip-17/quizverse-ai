import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { BattleRoomScreen } from "@/components/battle/battle-room";
import { Button } from "@/components/ui/button";
import { requireUserPage } from "@/lib/auth/session";
import { runtimeStatus } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { roomCodeSchema } from "@/lib/validation/schemas";
import { getBattle } from "@/services/battles";

export const metadata: Metadata = { title: "Battle room" };

export default async function BattleRoomPage({ params }: PageProps<"/battle/[roomCode]">) {
  const user = await requireUserPage();
  const code = roomCodeSchema.safeParse((await params).roomCode);
  const view = code.success
    ? await getBattle(user, code.data).catch((e: unknown) => {
        if (e instanceof AppError && e.code === "not_found") return null;
        throw e;
      })
    : null;
  if (!view) {
    return (
      <main className="mx-auto flex max-w-lg flex-1 flex-col items-start justify-center">
        <SearchX className="size-10 text-rival" strokeWidth={1.6} aria-hidden="true" />
        <h1 className="display mt-6 text-4xl">No room with that code</h1>
        <p className="mt-4 leading-relaxed text-muted-foreground">Check the six characters with whoever invited you. Rooms close after 30 minutes if nobody starts the match.</p>
        <div className="mt-8 flex gap-3">
          <Button asChild><Link href="/battle?tab=join">Try another code</Link></Button>
          <Button asChild variant="outline"><Link href="/battle">Create a room</Link></Button>
        </div>
      </main>
    );
  }
  return <BattleRoomScreen initial={view} realtime={runtimeStatus().realtime} />;
}
