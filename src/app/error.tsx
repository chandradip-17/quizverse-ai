"use client";

import { ErrorView } from "@/components/common/error-view";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <div className="px-5"><ErrorView retry={retry} home="/" /></div>;
}
