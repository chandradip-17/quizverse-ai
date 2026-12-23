import { authed } from "@/lib/api";
import { getStore } from "@/lib/database";
import { toSummary } from "@/services/quizzes";

export const GET = authed({}, async ({ user }) => (await getStore().listQuizzes(user.id)).map(toSummary));
