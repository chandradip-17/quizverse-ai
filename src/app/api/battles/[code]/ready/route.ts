import { z } from "zod";
import { authed } from "@/lib/api";
import { roomCodeSchema } from "@/lib/validation/schemas";
import { setReady } from "@/services/battles";

const body = z.object({ ready: z.boolean() });

export const POST = authed<{ code: string }, typeof body>({ body }, ({ user, params, body }) =>
  setReady(user, roomCodeSchema.parse(params.code), body.ready),
);
