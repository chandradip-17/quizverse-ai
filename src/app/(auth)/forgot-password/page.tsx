import type { Metadata } from "next";
import { AccountsOff, ForgotForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { hasSupabase } from "@/lib/env";

export const metadata: Metadata = { title: "Reset password" };

export default async function ForgotPage() {
  return hasSupabase() ? <ForgotForm /> : <AccountsOff signedIn={!!(await getCurrentUser())} />;
}
