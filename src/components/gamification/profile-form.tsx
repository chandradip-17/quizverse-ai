"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { PlayerAvatar } from "@/components/brand/avatar";
import { Field } from "@/components/common/ui";
import { Segmented } from "@/components/common/segmented";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AVATARS } from "@/constants/config";
import { TOPICS } from "@/constants/topics";
import { api, messageOf } from "@/lib/client-api";
import { profileSchema, type ProfileInput } from "@/lib/validation/schemas";

export function ProfileForm({ initial }: { initial: ProfileInput }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, start] = useTransition();
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const set = <K extends keyof ProfileInput>(k: K, v: ProfileInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <form
      noValidate
      className="panel space-y-8 p-6 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        const v = profileSchema.safeParse(form);
        if (!v.success) return setErrors(Object.fromEntries(v.error.issues.map((i) => [String(i.path[0]), i.message])));
        setErrors({});
        start(async () => {
          try {
            await api("/profile", v.data, "PATCH");
            toast.success("Profile saved.");
            router.refresh();
          } catch (err) {
            toast.error(messageOf(err));
          }
        });
      }}
    >
      <Field label="Display name" htmlFor="displayName" error={errors.displayName}>
        <Input id="displayName" value={form.displayName} maxLength={40} autoComplete="nickname" aria-invalid={!!errors.displayName} onChange={(e) => set("displayName", e.target.value)} />
      </Field>

      <div className="space-y-3">
        <Label asChild><p>Avatar</p></Label>
        <div role="radiogroup" aria-label="Avatar" className="flex flex-wrap gap-2.5">
          {AVATARS.map((a) => (
            <button key={a} type="button" role="radio" aria-checked={form.avatar === a} aria-label={a} onClick={() => set("avatar", a)}
              className={cn("rounded-[1.15rem] border-2 p-1 transition-colors", form.avatar === a ? "border-brand" : "border-transparent hover:border-line-strong")}>
              <PlayerAvatar id={a} className="size-12" />
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <Label asChild><p>Preferred topics</p></Label>
        <p className="text-sm text-muted-foreground">These come first in the Practice Arena.</p>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((t) => {
            const on = form.preferredTopics.includes(t.topic);
            return (
              <button key={t.slug} type="button" aria-pressed={on} onClick={() => set("preferredTopics", on ? form.preferredTopics.filter((x) => x !== t.topic) : [...form.preferredTopics, t.topic])}
                className={cn("h-10 rounded-lg border px-3.5 text-sm transition-colors", on ? "border-brand bg-brand/18 font-medium" : "border-line-strong bg-white/[0.02] text-muted-foreground hover:text-foreground")}>
                {t.topic}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <Label asChild><p>Daily goal</p></Label>
        <Segmented label="Daily goal" value={form.dailyGoal} onChange={(v) => set("dailyGoal", v)} options={[5, 10, 20, 30, 50].map((n) => ({ value: n, label: `${n} questions` }))} />
      </div>

      <Field label="Learning goal" htmlFor="learningGoal" error={errors.learningGoal} hint={`${form.learningGoal.length} of 200 characters`}>
        <Textarea id="learningGoal" value={form.learningGoal} maxLength={200} rows={3} placeholder="Pass my databases exam in March" onChange={(e) => set("learningGoal", e.target.value)} />
      </Field>

      <div className="flex gap-3 border-t border-line pt-6">
        <Button type="submit" disabled={!dirty || busy}>{busy && <LoaderCircle className="animate-spin" aria-hidden="true" />} Save changes</Button>
        <Button type="button" variant="ghost" disabled={!dirty || busy} onClick={() => { setForm(initial); setErrors({}); }}>Discard</Button>
      </div>
    </form>
  );
}
