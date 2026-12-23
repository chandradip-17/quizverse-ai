import "server-only";

/** Read lazily so a missing key degrades a feature instead of crashing the app. */
const read = (name: string) => process.env[name]?.trim() || null;

export const env = {
  supabaseUrl: () => read("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: () => read("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceKey: () => read("SUPABASE_SERVICE_ROLE_KEY"),
  anthropicKey: () => read("ANTHROPIC_API_KEY"),
  anthropicModel: () => read("ANTHROPIC_MODEL") ?? "claude-opus-5-6",
  sessionSecret: () => read("SESSION_SECRET"),
};

export const hasSupabase = () =>
  Boolean(env.supabaseUrl() && env.supabaseAnonKey() && env.supabaseServiceKey());
export const hasAI = () => Boolean(env.anthropicKey());

export interface RuntimeStatus {
  ai: boolean;
  accounts: boolean;
  realtime: "supabase" | "local";
}
/** Safe for the client: capability flags only, never values. */
export const runtimeStatus = (): RuntimeStatus => ({
  ai: hasAI(),
  accounts: hasSupabase(),
  realtime: hasSupabase() ? "supabase" : "local",
});
