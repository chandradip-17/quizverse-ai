import { authed } from "@/lib/api";
import { getOwnQuiz, toSummary } from "@/services/quizzes";

export const GET = authed<{ id: string }>({}, async ({ user, params }) => toSummary(await getOwnQuiz(user, params.id)));
