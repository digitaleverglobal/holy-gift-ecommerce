import { Suspense } from "react";
import { HighlightProductsPage } from "./components/HighlightProductsPage";
import { getHighlightProductTypes } from "./lib/actions";
import { Skeleton } from "@/components/ui/skeleton";

function HighlightProductsPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    </div>
  );
}

export default async function HighlightProductsPageWrapper() {
  return (
    <div className="container mx-auto py-6">
      <Suspense fallback={<HighlightProductsPageSkeleton />}>
        <HighlightProductsContent />
      </Suspense>
    </div>
  );
}

async function HighlightProductsContent() {
  const highlightTypes = await getHighlightProductTypes();

  return <HighlightProductsPage highlightTypes={highlightTypes} />;
}
