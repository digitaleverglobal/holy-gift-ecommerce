import { Suspense } from "react";
import { SearchResults } from "@/features/client/product/components/SearchResults";
import { getSiteSettings } from "@/lib/site-settings/server";

// Loading skeleton for search results
function SearchResultsSkeleton() {
  return (
    <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="py-8">
        {/* Header skeleton */}
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-4" />
          <div className="h-4 bg-gray-200 rounded w-32 mb-8" />
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar skeleton */}
          <div className="lg:w-1/4">
            <div className="animate-pulse space-y-6">
              <div className="h-6 bg-gray-200 rounded w-24" />
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-4 bg-gray-200 rounded w-32" />
                ))}
              </div>
            </div>
          </div>

          {/* Products grid skeleton */}
          <div className="lg:w-3/4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-square w-full bg-gray-200 rounded-lg" />
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-4 bg-gray-200 rounded w-1/3" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Suspense fallback={<SearchResultsSkeleton />}>
        <SearchResults />
      </Suspense>
    </div>
  );
}

export async function generateMetadata() {
  const { siteName } = await getSiteSettings();
  return {
    title: `Products - ${siteName} Ecommerce`,
    description:
      "Browse our collection of premium products. Find electronics, fashion, home decor and more.",
  };
}
