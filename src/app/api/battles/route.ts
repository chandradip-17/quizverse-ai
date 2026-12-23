import { authed } from "@/lib/api";
import { createBattleSchema } from "@/lib/validation/schemas";
import { createBattle } from "@/services/battles";

export const POST = authed({ body: createBattleSchema, rate: ["battle-create", 12, 60_000] }, ({ user, body }) =>
  createBattle(user, body),
);
