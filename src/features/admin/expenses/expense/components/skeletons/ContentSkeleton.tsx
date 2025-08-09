import { Skeleton } from "@/components/ui/skeleton";
import { StatsCardsSkeleton } from "./StatsCardsSkeleton";
import { DataTableSkeleton } from "./DataTableSkeleton";
import { PurposeManagementSkeleton } from "./PurposeManagementSkeleton";

interface ContentSkeletonProps {
  type: "expenses" | "incomes" | "purposes";
}

export function ContentSkeleton({ type }: ContentSkeletonProps) {
  if (type === "purposes") {
    return <PurposeManagementSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="flex gap-2 justify-end">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-10 w-28" />
      </div>

      {/* Stats Cards */}
      <StatsCardsSkeleton />

      {/* Data Table */}
      <DataTableSkeleton />
    </div>
  );
}
