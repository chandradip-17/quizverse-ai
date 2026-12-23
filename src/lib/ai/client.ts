import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { env, hasAI } from "@/lib/env";
import { AppError } from "@/lib/errors";

const g = globalThis as unknown as { __qvAnthropic?: Anthropic };
function client() {
  if (!hasAI()) throw new AppError("ai_unavailable", "Live AI is not configured.");
  return (g.__qvAnthropic ??= new Anthropic({ apiKey: env.anthropicKey()!, maxRetries: 1 }));
}

/** Maps provider failures to a message that is safe and useful to show. */
function toAppError(e: unknown): AppError {
  if (e instanceof AppError) return e;
  console.error("[ai]", e instanceof Error ? `${e.name}: ${e.message}` : e);
  if (e instanceof Anthropic.RateLimitError)
    return new AppError("ai_unavailable", "The AI service is busy. Try again in a moment.");
  if (e instanceof Anthropic.AuthenticationError)
    return new AppError("ai_unavailable", "The AI service rejected this server's API key.");
  if (e instanceof Anthropic.APIConnectionTimeoutError)
    return new AppError("ai_unavailable", "The AI service took too long to answer.");
  if (e instanceof Anthropic.APIConnectionError)
    return new AppError("ai_unavailable", "The AI service could not be reached.");
  return new AppError("ai_unavailable", "The AI service could not complete this request.");
}

const common = () => ({
  model: env.anthropicModel(),
  // A refused request is retried on a fallback model inside the same call.
  betas: ["server-side-fallback-2026-07-01" as const],
  fallbacks: "default" as const,
});

export async function askForJson<T extends z.ZodType>(args: {
  system: string;
  prompt: string;
  schema: T;
  timeoutMs: number;
}): Promise<z.infer<T>> {
  try {
    const res = await client().beta.messages.parse(
      {
        ...common(),
        max_tokens: 16_000,
        system: args.system,
        messages: [{ role: "user", content: args.prompt }],
        output_config: { effort: "medium", format: betaZodOutputFormat(args.schema) },
      },
      { timeout: args.timeoutMs },
    );
    if (res.stop_reason !== "end_turn" || !res.parsed_output) {
      throw new AppError("ai_unavailable", "The AI could not produce a usable result for this topic.");
    }
    return res.parsed_output as z.infer<T>;
  } catch (e) {
    throw toAppError(e);
  }
}

export async function askForText(args: { system: string; prompt: string; timeoutMs: number }) {
  try {
    const res = await client().beta.messages.create(
      {
        ...common(),
        max_tokens: 4_000,
        system: args.system,
        messages: [{ role: "user", content: args.prompt }],
        output_config: { effort: "low" },
      },
      { timeout: args.timeoutMs },
    );
    const text = res.content
      .flatMap((b) => (b.type === "text" ? [b.text] : []))
      .join("")
      .trim();
    if (res.stop_reason === "refusal" || !text) {
      throw new AppError("ai_unavailable", "The tutor could not answer that one.");
    }
    return text;
  } catch (e) {
    throw toAppError(e);
  }
}
