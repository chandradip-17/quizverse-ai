import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountsOff, LoginForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { hasSupabase } from "@/lib/env";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const user = await getCurrentUser();
  if (user && !user.isGuest) redirect("/dashboard");
  if (!hasSupabase()) return <AccountsOff signedIn={!!user} />;
  return <LoginForm linkError={(await searchParams).error === "link"} />;
}
