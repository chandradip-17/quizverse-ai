import { authed } from "@/lib/api";
import { changePasswordSchema } from "@/lib/validation/schemas";
import { changePassword } from "@/services/accounts";

export const POST = authed({ body: changePasswordSchema, rate: ["password", 10, 10 * 60_000] }, async ({ user, body }) => {
  await changePassword(user, body);
  return { changed: true };
});
