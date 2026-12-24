import type { ErrorCode } from "@/lib/errors";

/** Browser side of the `{ ok, data } | { ok, error }` envelope in src/lib/api.ts. */
export class ApiError extends Error {
  constructor(
    public readonly code: ErrorCode | "network",
    message: string,
  ) {
    super(message);
  }
}

const unreachable = () =>
  new ApiError("network", "Could not reach the server. Check your connection and try again.");

/** `timeoutMs` gives up on a reply that never comes. The default outlasts the slowest route, quiz generation. */
export async function api<T>(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
  timeoutMs = 185_000,
): Promise<T> {
  const signal = AbortSignal.timeout(timeoutMs);
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      cache: "no-store",
      signal,
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch {
    throw unreachable();
  }
  const json = await res.json().catch(() => null);
  if (signal.aborted) throw unreachable();
  if (!json?.ok) {
    throw new ApiError(json?.error?.code ?? "internal", json?.error?.message ?? "Something went wrong. Try again.");
  }
  return json.data as T;
}

export const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Try again.");
