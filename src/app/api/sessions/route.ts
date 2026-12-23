import { authed } from "@/lib/api";
import { startSessionSchema } from "@/lib/validation/schemas";
import { startSession } from "@/services/sessions";

export const POST = authed({ body: startSessionSchema, rate: ["session", 40, 60_000] }, ({ user, body }) =>
  startSession(user, body),
);
