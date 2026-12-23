import { authed } from "@/lib/api";
import { answerSchema } from "@/lib/validation/schemas";
import { submitAnswer } from "@/services/sessions";

export const POST = authed<{ id: string }, typeof answerSchema>({ body: answerSchema }, ({ user, params, body }) =>
  submitAnswer(user, params.id, body),
);
