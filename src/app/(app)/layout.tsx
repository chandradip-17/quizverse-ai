import { TutorProvider } from "@/components/tutor/tutor-panel";
import { requireUserPage } from "@/lib/auth/session";
import { hasAI } from "@/lib/env";

export const metadata = { robots: { index: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUserPage();
  return <TutorProvider live={hasAI()}>{children}</TutorProvider>;
}
