import { SearchResults } from "@/features/client/product/components/SearchResults";
import { Suspense } from "react";

// Force dynamic rendering for this page
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function SearchPage() {
  return (
    <div className="min-h-screen">
      <main className="py-8">
        <Suspense fallback={<div className="text-center py-8">Loading...</div>}>
          <SearchResults />
        </Suspense>
      </main>
    </div>
  );
}
