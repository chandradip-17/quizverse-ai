import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New password" };

/** Reached through the emailed link, which signs the person in first. */
export default async function ResetPage() {
  const user = await getCurrentUser();
  if (!user || user.isGuest) redirect("/forgot-password");
  return <ResetForm />;
}
