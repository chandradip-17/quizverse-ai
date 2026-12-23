import { authed } from "@/lib/api";
import { roomCodeSchema } from "@/lib/validation/schemas";
import * as battles from "@/services/battles";

export const POST = authed<{ code: string }>({}, ({ user, params }) =>
  battles.advanceBattle(user, roomCodeSchema.parse(params.code)),
);
