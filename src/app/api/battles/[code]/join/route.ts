import { authed } from "@/lib/api";
import { roomCodeSchema } from "@/lib/validation/schemas";
import { joinBattle } from "@/services/battles";

/** Tight limit: this is the endpoint someone would use to guess room codes. */
export const POST = authed<{ code: string }>({ rate: ["battle-join", 20, 60_000] }, ({ user, params }) =>
  joinBattle(user, roomCodeSchema.parse(params.code)),
);
