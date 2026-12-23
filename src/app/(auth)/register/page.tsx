import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountsOff, RegisterForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { hasSupabase } from "@/lib/env";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user && !user.isGuest) redirect("/dashboard");
  return hasSupabase() ? <RegisterForm /> : <AccountsOff signedIn={!!user} />;
}
