"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { Field, Notice } from "@/components/common/ui";
import { EnterButton } from "@/components/layout/enter-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, messageOf } from "@/lib/client-api";
import { changePasswordSchema, loginSchema, registerSchema } from "@/lib/validation/schemas";

type Errors = Record<string, string>;
const issues = (e: z.ZodError): Errors => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));

/** Checks the form in the browser, posts it, then moves on. The server checks everything again. */
function useAuthForm<S extends z.ZodType>(schema: S, path: string, next: string, done?: () => void) {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = schema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!v.success) return setErrors(issues(v.error));
    setErrors({});
    setBusy(true);
    try {
      await api(path, v.data);
      done?.();
      router.push(next);
      router.refresh();
    } catch (err) {
      setErrors({ form: messageOf(err) });
      setBusy(false);
    }
  };
  return { errors, busy, onSubmit };
}

function TextField({ name, label, errors, ...props }: { name: string; label: string; errors: Errors } & React.ComponentProps<typeof Input>) {
  return (
    <Field label={label} htmlFor={name} error={errors[name]}>
      <Input id={name} name={name} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-error` : undefined} {...props} />
    </Field>
  );
}
const FormError = ({ text }: { text?: string }) =>
  text ? <div role="alert"><Notice icon={TriangleAlert} tone="danger">{text}</Notice></div> : null;
const Submit = ({ busy, children }: { busy: boolean; children: React.ReactNode }) => (
  <Button type="submit" size="lg" className="w-full" disabled={busy}>
    {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />}
    {children}
  </Button>
);
const Title = ({ children, sub }: { children: React.ReactNode; sub: string }) => (
  <div className="mb-8">
    <h1 className="display text-4xl">{children}</h1>
    <p className="mt-3 leading-relaxed text-muted-foreground">{sub}</p>
  </div>
);

export function GuestOptions({ signedIn, lead }: { signedIn: boolean; lead?: boolean }) {
  return (
    <div className="grid gap-2.5">
      <EnterButton href="/dashboard" signedIn={signedIn} sample size="lg" variant={lead ? "default" : "outline"} className="w-full">
        {signedIn ? "Continue as guest" : "Try the demo with sample history"}
      </EnterButton>
      {!signedIn && (
        <EnterButton href="/dashboard" signedIn={false} size="lg" variant={lead ? "outline" : "ghost"} className="w-full">
          Start as a new guest
        </EnterButton>
      )}
    </div>
  );
}

/** Shown when the server has no database. Says so instead of showing a form that cannot work. */
export function AccountsOff({ signedIn }: { signedIn: boolean }) {
  return (
    <>
      <Title sub="This server runs in local demo mode, so email accounts are turned off. Everything else works as a guest.">Continue as a guest</Title>
      <GuestOptions signedIn={signedIn} lead />
      <p className="mt-7 text-sm leading-relaxed text-muted-foreground">
        To turn on accounts, add a database address to <code className="font-mono text-foreground">.env.local</code>. The README has the steps.
      </p>
    </>
  );
}

const Or = () => (
  <div className="my-6 flex items-center gap-4 text-sm text-muted-foreground" role="separator">
    <span className="h-px flex-1 bg-line-strong" />or<span className="h-px flex-1 bg-line-strong" />
  </div>
);

export function LoginForm() {
  const { errors, busy, onSubmit } = useAuthForm(loginSchema, "/auth/login", "/dashboard");
  return (
    <>
      <Title sub="Pick up where the engine left you.">Welcome back</Title>
      <form noValidate className="space-y-5" onSubmit={onSubmit}>
        <FormError text={errors.form} />
        <TextField name="email" label="Email" type="email" autoComplete="email" errors={errors} />
        <TextField name="password" label="Password" type="password" autoComplete="current-password" errors={errors} />
        <Submit busy={busy}>Log in</Submit>
      </form>
      <p className="mt-5 text-sm text-muted-foreground">
        New here? <Link href="/register" className="text-brand-text hover:underline">Create an account</Link>
      </p>
      <Or />
      <GuestOptions signedIn={false} />
    </>
  );
}

export function RegisterForm() {
  const { errors, busy, onSubmit } = useAuthForm(registerSchema, "/auth/register", "/dashboard");
  return (
    <>
      <Title sub="Your mastery, streak and battles, kept across devices.">Create your account</Title>
      <form noValidate className="space-y-5" onSubmit={onSubmit}>
        <FormError text={errors.form} />
        <TextField name="displayName" label="Display name" autoComplete="nickname" errors={errors} />
        <TextField name="email" label="Email" type="email" autoComplete="email" errors={errors} />
        <TextField name="password" label="Password" type="password" autoComplete="new-password" errors={errors} />
        <p className="text-sm leading-relaxed text-muted-foreground">Save your password somewhere safe. This site does not send email, so it cannot reset one you forget.</p>
        <Submit busy={busy}>Create account</Submit>
      </form>
      <p className="mt-5 text-sm text-muted-foreground">
        Already have one? <Link href="/login" className="text-brand-text hover:underline">Log in</Link>
      </p>
      <Or />
      <GuestOptions signedIn={false} />
    </>
  );
}

export function ChangePasswordForm() {
  const { errors, busy, onSubmit } = useAuthForm(changePasswordSchema, "/auth/password", "/settings", () =>
    toast.success("Password changed. Other devices are signed out."),
  );
  return (
    <>
      <Title sub="This signs you out on every other device.">Change your password</Title>
      <form noValidate className="space-y-5" onSubmit={onSubmit}>
        <FormError text={errors.form} />
        <TextField name="current" label="Current password" type="password" autoComplete="current-password" errors={errors} />
        <TextField name="password" label="New password" type="password" autoComplete="new-password" errors={errors} />
        <Submit busy={busy}>Save password</Submit>
      </form>
      <p className="mt-5 text-sm"><Link href="/settings" className="text-brand-text hover:underline">Back to settings</Link></p>
    </>
  );
}
