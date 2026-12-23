import { authed } from "@/lib/api";
import { generateSchema } from "@/lib/validation/schemas";
import { generateQuiz } from "@/services/quizzes";

/** Live generation can take a while for long quizzes. */
export const maxDuration = 180;

export const POST = authed(
  { body: generateSchema, rate: ["generate", 12, 60_000] },
  ({ user, body }) => generateQuiz(user, body),
);
