"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, MailCheck, TriangleAlert } from "lucide-react";
import type { z } from "zod";
import { Field, Notice } from "@/components/common/ui";
import { EnterButton } from "@/components/layout/enter-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { loginSchema, registerSchema } from "@/lib/validation/schemas";

type Errors = Record<string, string>;
const issues = (e: z.ZodError): Errors => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));
/** Supabase says whether an address exists in some messages. Keep ours neutral. */
const friendly = (m: string) =>
  /invalid login/i.test(m) ? "That email and password don't match an account."
  : /not confirmed/i.test(m) ? "Confirm your email first. Check your inbox for the link."
  : /rate|too many|security purposes/i.test(m) ? "Too many attempts. Wait a minute and try again."
  : /fetch|network/i.test(m) ? "Could not reach the sign-in service. Try again."
  : m;

function useAuthForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const run = async (task: () => Promise<{ error: { message: string } | null }>, done: () => void) => {
    setErrors({});
    setBusy(true);
    try {
      const { error } = await task();
      if (error) setErrors({ form: friendly(error.message) });
      else done();
    } catch {
      setErrors({ form: "Could not reach the sign-in service. Try again." });
    } finally {
      setBusy(false);
    }
  };
  return { errors, setErrors, busy, run };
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
const Sent = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div role="status">
    <MailCheck className="size-9 text-signal" strokeWidth={1.6} aria-hidden="true" />
    <h1 className="display mt-6 text-3xl">{title}</h1>
    <p className="mt-3 leading-relaxed text-muted-foreground">{children}</p>
    <Button asChild variant="outline" className="mt-8"><Link href="/login">Back to log in</Link></Button>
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

/** Shown when the server has no Supabase keys. Says so instead of showing a form that cannot work. */
export function AccountsOff({ signedIn }: { signedIn: boolean }) {
  return (
    <>
      <Title sub="This server runs in local demo mode, so email accounts are turned off. Everything else works as a guest.">Continue as a guest</Title>
      <GuestOptions signedIn={signedIn} lead />
      <p className="mt-7 text-sm leading-relaxed text-muted-foreground">
        To turn on accounts, add Supabase keys to <code className="font-mono text-foreground">.env.local</code>. The README has the steps.
      </p>
    </>
  );
}

const Or = () => (
  <div className="my-6 flex items-center gap-4 text-sm text-muted-foreground" role="separator">
    <span className="h-px flex-1 bg-line-strong" />or<span className="h-px flex-1 bg-line-strong" />
  </div>
);

export function LoginForm({ linkError }: { linkError: boolean }) {
  const router = useRouter();
  const { errors, setErrors, busy, run } = useAuthForm();
  return (
    <>
      <Title sub="Pick up where the engine left you.">Welcome back</Title>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const v = loginSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
          if (!v.success) return setErrors(issues(v.error));
          void run(() => supabaseBrowser().auth.signInWithPassword(v.data), () => {
            router.push("/dashboard");
            router.refresh();
          });
        }}
      >
        <FormError text={errors.form ?? (linkError && !busy ? "That link is invalid or has expired. Ask for a new one." : undefined)} />
        <TextField name="email" label="Email" type="email" autoComplete="email" errors={errors} />
        <TextField name="password" label="Password" type="password" autoComplete="current-password" errors={errors} />
        <Submit busy={busy}>Log in</Submit>
      </form>
      <p className="mt-5 flex justify-between text-sm">
        <Link href="/register" className="text-brand-text hover:underline">Create an account</Link>
        <Link href="/forgot-password" className="text-muted-foreground hover:text-foreground hover:underline">Forgot password?</Link>
      </p>
      <Or />
      <GuestOptions signedIn={false} />
    </>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const { errors, setErrors, busy, run } = useAuthForm();
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) return <Sent title="Confirm your email">We sent a link to {sentTo}. Open it on this device to finish signing up.</Sent>;
  return (
    <>
      <Title sub="Your mastery, streak and battles, kept across devices.">Create your account</Title>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const v = registerSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
          if (!v.success) return setErrors(issues(v.error));
          const { email, password, displayName } = v.data;
          let live = false;
          void run(
            async () => {
              const res = await supabaseBrowser().auth.signUp({
                email,
                password,
                options: { data: { display_name: displayName }, emailRedirectTo: `${location.origin}/auth/callback` },
              });
              live = !!res.data.session;
              return res;
            },
            () => {
              if (!live) return setSentTo(email);
              router.push("/dashboard");
              router.refresh();
            },
          );
        }}
      >
        <FormError text={errors.form} />
        <TextField name="displayName" label="Display name" autoComplete="nickname" errors={errors} />
        <TextField name="email" label="Email" type="email" autoComplete="email" errors={errors} />
        <TextField name="password" label="Password" type="password" autoComplete="new-password" errors={errors} />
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

export function ForgotForm() {
  const { errors, setErrors, busy, run } = useAuthForm();
  const [sent, setSent] = useState(false);
  if (sent) return <Sent title="Check your inbox">If that address has an account, a reset link is on its way.</Sent>;
  return (
    <>
      <Title sub="Enter your email and we'll send a link to set a new one.">Reset your password</Title>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const v = loginSchema.shape.email.safeParse(new FormData(e.currentTarget).get("email"));
          if (!v.success) return setErrors({ email: v.error.issues[0].message });
          void run(
            () => supabaseBrowser().auth.resetPasswordForEmail(v.data, { redirectTo: `${location.origin}/auth/callback?next=/reset-password` }),
            () => setSent(true),
          );
        }}
      >
        <FormError text={errors.form} />
        <TextField name="email" label="Email" type="email" autoComplete="email" errors={errors} />
        <Submit busy={busy}>Send reset link</Submit>
      </form>
      <p className="mt-5 text-sm"><Link href="/login" className="text-brand-text hover:underline">Back to log in</Link></p>
    </>
  );
}

export function ResetForm() {
  const router = useRouter();
  const { errors, setErrors, busy, run } = useAuthForm();
  return (
    <>
      <Title sub="Choose something you don't use anywhere else.">Set a new password</Title>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const v = registerSchema.shape.password.safeParse(new FormData(e.currentTarget).get("password"));
          if (!v.success) return setErrors({ password: v.error.issues[0].message });
          void run(() => supabaseBrowser().auth.updateUser({ password: v.data }), () => router.push("/dashboard"));
        }}
      >
        <FormError text={errors.form} />
        <TextField name="password" label="New password" type="password" autoComplete="new-password" errors={errors} />
        <Submit busy={busy}>Save password</Submit>
      </form>
    </>
  );
}
