import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="pt-2">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="mt-10 h-96 w-full rounded-3xl" />
    </div>
  );
}
