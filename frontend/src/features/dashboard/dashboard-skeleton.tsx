import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div aria-label="Loading dashboard" role="status" className="flex flex-col gap-7">
      <Skeleton className="h-29" />
      <div className="grid gap-7 xl:grid-cols-[2fr_3fr]">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}
