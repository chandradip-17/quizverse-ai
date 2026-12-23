import { z } from "zod";
import { authed } from "@/lib/api";
import { getStore } from "@/lib/database";
import { getOwnQuiz } from "@/services/quizzes";

const body = z.object({ saved: z.boolean() });

export const POST = authed<{ id: string }, typeof body>({ body }, async ({ user, params, body }) => {
  await getOwnQuiz(user, params.id);
  await getStore().setQuizSaved(params.id, user.id, body.saved);
  return { saved: body.saved };
});
