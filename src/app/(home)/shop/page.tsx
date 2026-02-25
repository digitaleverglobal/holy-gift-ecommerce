import { SearchResults } from "@/features/client/product/components/SearchResults";
import { Suspense } from "react";

export default function ShopPage() {
  return (
    <div className="min-h-screen">
      <main className="md:py-8">
        <Suspense fallback={<div className="text-center py-8">Loading...</div>}>
          <SearchResults />
        </Suspense>
      </main>
    </div>
  );
}
