import { Skeleton } from "@/components/ui/skeleton";

export function TabsSkeleton() {
  return (
    <div className="w-full">
      <div className="grid w-full grid-cols-2 h-10 p-1 bg-muted rounded-md">
        <Skeleton className="h-8 rounded-sm" />
        <Skeleton className="h-8 rounded-sm" />
      </div>
    </div>
  );
}
