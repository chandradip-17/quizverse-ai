import { authed } from "@/lib/api";
import { battleAnswerSchema, roomCodeSchema } from "@/lib/validation/schemas";
import { submitBattleAnswer } from "@/services/battles";

export const POST = authed<{ code: string }, typeof battleAnswerSchema>(
  { body: battleAnswerSchema },
  ({ user, params, body }) =>
    submitBattleAnswer(user, roomCodeSchema.parse(params.code), body.round, body.selectedIndex),
);
