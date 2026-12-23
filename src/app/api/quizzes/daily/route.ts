import { authed } from "@/lib/api";
import { createDailyQuiz } from "@/services/quizzes";

export const POST = authed({ rate: ["daily", 10, 60_000] }, ({ user }) => createDailyQuiz(user));
