import { Footer } from "@/features/product/components/footer";
import { Navigation } from "@/features/product/components/navigation";
import { SearchResults } from "@/features/product/components/search-results";
import { Suspense } from "react";

export default function SearchPage() {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="py-8">
        <Suspense fallback={<div className="text-center py-8">Loading...</div>}>
          <SearchResults />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
