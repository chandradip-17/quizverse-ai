import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { QuizIntro } from "@/components/quiz/quiz-intro";
import { QuizPlayer } from "@/components/quiz/quiz-player";
import { requireUserPage } from "@/lib/auth/session";
import { AppError } from "@/lib/errors";
import { getOwnQuiz, toSummary } from "@/services/quizzes";
import { getSession, nextQuestion } from "@/services/sessions";

export const metadata: Metadata = { title: "Quiz" };

const orNull = <T,>(p: Promise<T>) =>
  p.catch((e: unknown) => {
    if (e instanceof AppError && e.code === "not_found") return null;
    throw e;
  });

/** Shows the start screen, or resumes the session named in the URL. Refreshing never restarts a clock. */
export default async function QuizPage({ params, searchParams }: PageProps<"/quiz/[id]">) {
  const user = await requireUserPage();
  const [{ id }, { session }] = await Promise.all([params, searchParams]);
  const quiz = await orNull(getOwnQuiz(user, id));
  if (!quiz) notFound();
  if (typeof session !== "string") return <QuizIntro quiz={toSummary(quiz)} />;

  let view = await orNull(getSession(user, session));
  if (!view || view.quizId !== quiz.id) notFound();
  if (view.status === "active" && !view.question && view.answered < view.length) view = await nextQuestion(user, session);
  if (view.status === "completed") redirect(`/results/${view.id}`);
  return <QuizPlayer initial={view} />;
}
