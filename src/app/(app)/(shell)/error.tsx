"use client";

import { ErrorView } from "@/components/common/error-view";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorView retry={retry} />;
}
