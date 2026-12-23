import "server-only";

/** Read lazily so a missing key degrades a feature instead of crashing the app. */
const read = (name: string) => process.env[name]?.trim() || null;

export const env = {
  databaseUrl: () => read("DATABASE_URL"),
  anthropicKey: () => read("ANTHROPIC_API_KEY"),
  anthropicModel: () => read("ANTHROPIC_MODEL") ?? "claude-opus-5-6",
  sessionSecret: () => read("SESSION_SECRET"),
};

/** The database brings stored progress, accounts and battles that work across server instances. */
export const hasDatabase = () => Boolean(env.databaseUrl());
export const hasAI = () => Boolean(env.anthropicKey());

export interface RuntimeStatus {
  ai: boolean;
  accounts: boolean;
  realtime: "poll" | "local";
}
/** Safe for the client: capability flags only, never values. */
export const runtimeStatus = (): RuntimeStatus => ({
  ai: hasAI(),
  accounts: hasDatabase(),
  realtime: hasDatabase() ? "poll" : "local",
});
