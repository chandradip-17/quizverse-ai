import { authed } from "@/lib/api";
import { profileSchema } from "@/lib/validation/schemas";
import { updateProfile } from "@/services/learners";

export const PATCH = authed({ body: profileSchema, rate: ["profile", 20, 60_000] }, async ({ user, body }) => {
  await updateProfile(user, body);
  return { saved: true };
});
