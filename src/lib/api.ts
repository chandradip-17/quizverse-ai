import "server-only";
import type { NextRequest } from "next/server";
import { ZodError, type z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getStore } from "@/lib/database";
import { AppError } from "@/lib/errors";
import type { Profile } from "@/types";

/** Every endpoint answers { ok: true, data } or { ok: false, error: { code, message } }. */
export const ok = (data: unknown, init?: ResponseInit) =>
  Response.json({ ok: true, data }, { ...init, headers: { "Cache-Control": "no-store", ...init?.headers } });

export function fail(e: unknown): Response {
  if (e instanceof ZodError) {
    return Response.json(
      { ok: false, error: { code: "bad_request", message: e.issues[0]?.message ?? "That request is not valid." } },
      { status: 400 },
    );
  }
  if (e instanceof AppError) {
    return Response.json({ ok: false, error: { code: e.code, message: e.message } }, { status: e.status });
  }
  // Log the detail, return none of it.
  console.error("[api]", e);
  return Response.json(
    { ok: false, error: { code: "internal", message: "Something went wrong on our side. Try again." } },
    { status: 500 },
  );
}

export const clientIp = (req: NextRequest) =>
  req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

export async function limit(key: string, max: number, windowMs: number) {
  if (!(await getStore().hitRateLimit(key, max, windowMs, Date.now()))) {
    throw new AppError("rate_limited", "You're going a little fast. Wait a moment and try again.");
  }
}

/** Cookies are SameSite=Lax; this also rejects cross-origin writes outright. */
export function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET") return;
  const origin = req.headers.get("origin");
  // "null" (sandboxed frames) and malformed values do not parse, and are refused too.
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== req.headers.get("host"))) {
    throw new AppError("forbidden", "Cross-site requests are not allowed.");
  }
}

export async function readJson<T extends z.ZodType>(req: NextRequest, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new AppError("bad_request", "The request body is not valid JSON.");
  }
  return schema.parse(raw);
}

interface Options<S extends z.ZodType | undefined> {
  body?: S;
  /** [bucket, requests, window in ms], counted per user. */
  rate?: [bucket: string, max: number, windowMs: number];
}

/** Wraps a handler with origin check, authentication, rate limit, validation and error mapping. */
export function authed<P extends Record<string, string>, S extends z.ZodType | undefined = undefined>(
  opts: Options<S>,
  handler: (ctx: {
    req: NextRequest;
    user: Profile;
    params: P;
    body: S extends z.ZodType ? z.infer<S> : undefined;
  }) => Promise<unknown>,
) {
  return async (req: NextRequest, ctx: { params: Promise<P> }) => {
    try {
      assertSameOrigin(req);
      const user = await requireUser();
      const [bucket, max, windowMs] = opts.rate ?? ["api", 240, 60_000];
      await limit(`${bucket}:${user.id}`, max, windowMs);
      const body = opts.body ? await readJson(req, opts.body) : undefined;
      const params = await ctx.params;
      return ok(await handler({ req, user, params, body: body as never }));
    } catch (e) {
      return fail(e);
    }
  };
}
