"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { EnterButton } from "@/components/layout/enter-button";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const LINKS = [
  ["How it works", "/#how"],
  ["Adaptive engine", "/#engine"],
  ["Battles", "/#battles"],
  ["Analytics", "/#analytics"],
] as const;

export function SiteNav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line glass">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-5 sm:px-8">
        <Link href="/" aria-label="QuizVerse AI home"><Logo /></Link>
        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map(([label, href]) => (
            <li key={href}>
              <a href={href} className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground">{label}</a>
            </li>
          ))}
        </ul>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          {signedIn ? (
            <Button asChild><Link href="/dashboard">Open dashboard</Link></Button>
          ) : (
            <>
              <Button asChild variant="ghost"><Link href="/login">Log in</Link></Button>
              <EnterButton href="/dashboard" signedIn={false} sample variant="outline">Try demo</EnterButton>
              <Button asChild><Link href="/register">Sign up</Link></Button>
            </>
          )}
        </div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="ml-auto md:hidden" aria-label="Open menu"><Menu className="size-5" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="gap-0 p-6">
            <SheetTitle className="text-base">Menu</SheetTitle>
            <SheetDescription className="sr-only">Site navigation</SheetDescription>
            <ul className="mt-6 space-y-1">
              {LINKS.map(([label, href]) => (
                <li key={href}>
                  <a href={href} onClick={() => setOpen(false)} className="block rounded-lg py-3 text-lg">{label}</a>
                </li>
              ))}
            </ul>
            <div className="mt-8 grid gap-2.5">
              {signedIn ? (
                <Button asChild size="lg"><Link href="/dashboard">Open dashboard</Link></Button>
              ) : (
                <>
                  <EnterButton href="/dashboard" signedIn={false} sample size="lg">Try demo</EnterButton>
                  <Button asChild size="lg" variant="outline"><Link href="/register">Sign up</Link></Button>
                  <Button asChild size="lg" variant="ghost"><Link href="/login">Log in</Link></Button>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </header>
  );
}
