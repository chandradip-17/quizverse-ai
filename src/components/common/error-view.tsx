"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorView({ retry, title = "This page didn't load", home = "/dashboard" }: { retry: () => void; title?: string; home?: string }) {
  return (
    <div role="alert" className="mx-auto flex max-w-lg flex-col items-start py-20">
      <h1 className="display text-4xl">{title}</h1>
      <p className="mt-4 leading-relaxed text-muted-foreground">
        Something failed on our side. Your answers and progress are saved after every question, so nothing is lost.
      </p>
      <div className="mt-8 flex gap-3">
        <Button onClick={retry}><RefreshCw aria-hidden="true" /> Try again</Button>
        <Button asChild variant="outline"><Link href={home}>Go to {home === "/" ? "home" : "dashboard"}</Link></Button>
      </div>
    </div>
  );
}
