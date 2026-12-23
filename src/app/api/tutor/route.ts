import { authed } from "@/lib/api";
import { tutorSchema } from "@/lib/validation/schemas";
import { askTutor } from "@/services/tutor";

export const maxDuration = 60;

export const POST = authed({ body: tutorSchema, rate: ["tutor", 20, 60_000] }, ({ user, body }) => askTutor(user, body));
