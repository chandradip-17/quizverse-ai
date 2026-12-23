import { z } from "zod";
import { AVATARS, CATEGORIES, LANGUAGES } from "@/constants/config";

/** Request bodies. Shared by the API routes and the forms that call them. */

export const generateSchema = z
  .object({
    topic: z.string().trim().max(120).default(""),
    category: z.enum(CATEGORIES),
    difficulty: z.enum(["beginner", "intermediate", "advanced", "expert", "adaptive"]),
    count: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(20)]),
    format: z.enum(["multiple_choice", "true_false", "mixed"]),
    language: z.enum(LANGUAGES),
    timeLimit: z.union([z.literal(0), z.literal(15), z.literal(30), z.literal(45), z.literal(60)]),
    focusConcept: z.string().trim().max(80).nullish(),
    /** Skip live AI and use the curated bank straight away. */
    preferBank: z.boolean().default(false),
  })
  .refine((v) => v.category !== "Custom Topic" || v.topic.length >= 2, {
    path: ["topic"],
    message: "Type a topic for a custom quiz.",
  });
export type GenerateInput = z.infer<typeof generateSchema>;

export const startSessionSchema = z.object({
  quizId: z.uuid(),
  mode: z.enum(["practice", "exam", "adaptive"]),
  timed: z.boolean().default(false),
});

export const answerSchema = z.object({
  questionId: z.string().min(1).max(120),
  selectedIndex: z.number().int().min(0).max(9).nullable(),
});

export const TUTOR_ACTIONS = [
  "simplify",
  "example",
  "mistake",
  "others",
  "memory",
  "summary",
  "question",
] as const;
export type TutorAction = (typeof TUTOR_ACTIONS)[number];

export const tutorSchema = z
  .object({
    context: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("question"), sessionId: z.uuid(), questionId: z.string().max(120) }),
      z.object({ kind: z.literal("session"), sessionId: z.uuid() }),
      z.object({
        kind: z.literal("concept"),
        topic: z.string().trim().min(1).max(120),
        concept: z.string().trim().min(1).max(120),
      }),
    ]),
    action: z.enum(TUTOR_ACTIONS),
    message: z.string().trim().max(500).optional(),
  })
  .refine((v) => v.action !== "question" || !!v.message, {
    path: ["message"],
    message: "Type a question first.",
  });
export type TutorInput = z.infer<typeof tutorSchema>;

export const createBattleSchema = z.object({
  source: z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("topic"),
      slug: z.string().max(60),
      difficulty: z.enum(["beginner", "intermediate", "advanced", "expert", "adaptive"]),
    }),
    z.object({ kind: z.literal("quiz"), quizId: z.uuid() }),
  ]),
  rounds: z.union([z.literal(5), z.literal(7), z.literal(10)]),
  secondsPerRound: z.union([z.literal(10), z.literal(15), z.literal(20), z.literal(30)]),
  bots: z.number().int().min(0).max(3),
});
export type CreateBattleInput = z.infer<typeof createBattleSchema>;

export const battleAnswerSchema = z.object({
  round: z.number().int().min(0).max(20),
  selectedIndex: z.number().int().min(0).max(9),
});

export const roomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-HJ-NP-Z2-9]{6}$/, "Room codes are 6 letters and numbers.");

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, "Use at least 2 characters.").max(40),
  avatar: z.enum(AVATARS),
  preferredTopics: z.array(z.string().max(60)).max(10),
  learningGoal: z.string().trim().max(200),
  dailyGoal: z.number().int().min(1).max(100),
});
export type ProfileInput = z.infer<typeof profileSchema>;

const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address."));
const newPassword = z.string().min(8, "Use at least 8 characters.").max(128, "Use at most 128 characters.");
const currentPassword = z.string().min(1, "Enter your password.").max(128, "That password is too long.");

export const registerSchema = z.object({
  displayName: z.string().trim().min(2, "Use at least 2 characters.").max(40),
  email,
  password: newPassword,
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({ email, password: currentPassword });
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z.object({ current: currentPassword, password: newPassword });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
