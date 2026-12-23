import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, CircleDashed } from "lucide-react";
import { DemoControls } from "@/components/gamification/demo-controls";
import { PageHeader, SectionTitle } from "@/components/common/ui";
import { Button } from "@/components/ui/button";
import { requireUserPage } from "@/lib/auth/session";
import { runtimeStatus } from "@/lib/env";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUserPage();
  const s = runtimeStatus();
  const rows = [
    { on: s.ai, name: "Live AI", yes: "Claude writes quizzes and tutor answers.", no: "Quizzes come from the curated bank, and the tutor uses curated notes." },
    { on: s.accounts, name: "Accounts and database", yes: "Email sign-in is on. Progress is stored in a Neon Postgres database.", no: "Guest profiles only. Progress is stored on this server's disk." },
    { on: true, name: "Realtime battles", yes: s.realtime === "poll" ? "Rooms sync through the database about once a second." : "Rooms sync through this server. Everyone must use the same address.", no: "" },
  ];
  return (
    <>
      <PageHeader title="Settings" />
      <div className="max-w-3xl space-y-5">
        <section className="panel p-6 sm:p-8">
          <SectionTitle hint="Read from the server just now.">What is running</SectionTitle>
          <ul>
            {rows.map((r) => (
              <li key={r.name} className="flex gap-4 border-t border-line py-4">
                {r.on ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-success-text" aria-hidden="true" /> : <CircleDashed className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                <div>
                  <p className="font-medium">{r.name} <span className="ml-1 font-normal text-muted-foreground">{r.on ? "on" : "off"}</span></p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{r.on ? r.yes : r.no}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {user.isGuest && (
          <section id="demo" className="panel scroll-mt-24 p-6 sm:p-8">
            <SectionTitle hint={user.hasSampleData ? "This profile includes labelled sample sessions." : "This profile only contains your own results."}>Demo data</SectionTitle>
            <DemoControls />
          </section>
        )}

        <section className="panel p-6 sm:p-8">
          <SectionTitle hint={user.isGuest ? "A guest profile lives in this browser. Ending the session signs you out of it for good." : "Signed in with email."}>Account</SectionTitle>
          <div className="flex flex-wrap gap-2.5">
            <Button asChild variant="outline"><Link href="/profile">Edit profile</Link></Button>
            {s.accounts && user.isGuest && <Button asChild variant="outline"><Link href="/register">Create an account</Link></Button>}
            {s.accounts && !user.isGuest && <Button asChild variant="outline"><Link href="/change-password">Change password</Link></Button>}
          </div>
        </section>
      </div>
    </>
  );
}
