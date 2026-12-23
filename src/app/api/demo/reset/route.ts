import { z } from "zod";
import { authed } from "@/lib/api";
import { resetDemo } from "@/services/learners";

export const POST = authed(
  { body: z.object({ sample: z.boolean() }), rate: ["reset", 10, 60_000] },
  async ({ user, body }) => {
    await resetDemo(user, body.sample);
    return { reset: true };
  },
);
