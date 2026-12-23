import { Skeleton } from "@/components/ui/skeleton";

export function PageSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-10 w-72 max-w-full" />
      <Skeleton className="mt-4 h-5 w-[28rem] max-w-full" />
      <div className="mt-9 grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-64 rounded-2xl" />
        {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-40 rounded-2xl lg:col-span-3" />)}
      </div>
    </div>
  );
}
