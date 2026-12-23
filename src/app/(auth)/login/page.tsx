import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountsOff, LoginForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { hasDatabase } from "@/lib/env";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user && !user.isGuest) redirect("/dashboard");
  return hasDatabase() ? <LoginForm /> : <AccountsOff signedIn={!!user} />;
}
