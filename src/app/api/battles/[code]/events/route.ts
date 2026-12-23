import type { NextRequest } from "next/server";
import { fail } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { subscribeLocal } from "@/lib/battle/bus";
import { hasSupabase } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { roomCodeSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

/** Local realtime: a stream of version numbers. With Supabase, clients use its Realtime service instead. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  try {
    await requireUser();
    if (hasSupabase()) throw new AppError("not_found", "This server uses Supabase Realtime.");
    const code = roomCodeSchema.parse((await ctx.params).code);
    const enc = new TextEncoder();
    let cleanup = () => {};
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const send = (text: string) => {
          try {
            controller.enqueue(enc.encode(text));
          } catch {
            cleanup();
          }
        };
        const off = subscribeLocal(code, (version) => send(`event: changed\ndata: {"version":${version}}\n\n`));
        const ping = setInterval(() => send(": ping\n\n"), 15_000);
        cleanup = () => {
          off();
          clearInterval(ping);
        };
        req.signal.addEventListener("abort", () => {
          cleanup();
          try {
            controller.close();
          } catch {
            // Already closed by the client.
          }
        });
        send("event: open\ndata: {}\n\n");
      },
      cancel: () => cleanup(),
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
    });
  } catch (e) {
    return fail(e);
  }
}
