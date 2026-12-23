import { z } from "zod";
import { authed } from "@/lib/api";
import { BATTLE } from "@/constants/config";
import { roomCodeSchema } from "@/lib/validation/schemas";
import { setBots } from "@/services/battles";

const body = z.object({ count: z.number().int().min(0).max(BATTLE.maxBots) });

export const POST = authed<{ code: string }, typeof body>({ body }, ({ user, params, body }) =>
  setBots(user, roomCodeSchema.parse(params.code), body.count),
);
