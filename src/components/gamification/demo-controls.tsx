"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api, messageOf } from "@/lib/client-api";

export function DemoControls() {
  const router = useRouter();
  const [ask, setAsk] = useState<"sample" | "empty" | null>(null);
  const [busy, start] = useTransition();
  const reset = (sample: boolean) =>
    start(async () => {
      try {
        await api("/demo/reset", { sample });
        setAsk(null);
        toast.success(sample ? "Demo restored with fresh sample history." : "Profile cleared.");
        router.refresh();
      } catch (e) {
        toast.error(messageOf(e));
      }
    });
  return (
    <>
      <div className="flex flex-wrap gap-2.5">
        <Button variant="outline" onClick={() => setAsk("sample")}><RotateCcw aria-hidden="true" /> Reset to sample history</Button>
        <Button variant="outline" onClick={() => setAsk("empty")}>Clear everything</Button>
      </div>
      <Dialog open={ask !== null} onOpenChange={(o) => !o && setAsk(null)}>
        <DialogContent className="p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl">{ask === "sample" ? "Reset the demo?" : "Clear this profile?"}</DialogTitle>
            <DialogDescription className="leading-relaxed">
              This permanently deletes your quizzes, results, XP, streak and achievements in this guest profile.{ask === "sample" ? " Sample history is then loaded again." : " You start from zero."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 border-0 bg-transparent p-0">
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button disabled={busy} onClick={() => reset(ask === "sample")}>{busy && <LoaderCircle className="animate-spin" aria-hidden="true" />} {ask === "sample" ? "Reset demo" : "Clear profile"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
