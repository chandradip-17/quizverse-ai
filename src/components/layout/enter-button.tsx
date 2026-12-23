"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, messageOf } from "@/lib/client-api";

type Props = Omit<React.ComponentProps<typeof Button>, "asChild" | "onClick"> & {
  href: string;
  /** Someone is already signed in, so this is just a link. */
  signedIn: boolean;
  /** Load the labelled sample history into the new guest profile. */
  sample?: boolean;
};

/** One click into the product: starts a guest session when there is none. */
export function EnterButton({ href, signedIn, sample = false, children, ...props }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();
  if (signedIn) {
    return (
      <Button asChild {...props}>
        <Link href={href}>{children}</Link>
      </Button>
    );
  }
  const loading = busy || pending;
  return (
    <Button
      {...props}
      disabled={loading}
      onClick={async () => {
        setBusy(true);
        try {
          await api("/demo/guest", { sample });
          start(() => router.push(href));
        } catch (e) {
          toast.error(messageOf(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      {loading && <LoaderCircle className="animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}
