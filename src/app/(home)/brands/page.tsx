import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { getBrandsWithProducts } from "@/lib/api/brands-server";
import { BrandsFilter } from "@/components/Shared/BrandsFilter";
import { BrandsSkeleton } from "@/components/Shared/BrandsSkeleton";
import { Suspense } from "react";

// Force dynamic rendering for this page
export const dynamic = "force-dynamic";
export const revalidate = 0;

// Async component for fetching brands data
async function BrandsContent() {
  try {
    const brandsResponse = await getBrandsWithProducts();

    if (!brandsResponse.status || !brandsResponse.data.brands) {
      return (
        <div className="min-h-screen">
          <main className="py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <Breadcrumbs
                items={[
                  { label: "Home", href: "/" },
                  { label: "Brands", href: "/brands" },
                ]}
              />

              <div className="mt-8 text-center">
                <h1 className="text-4xl font-bold text-foreground mb-4">
                  Our Brands
                </h1>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
                  Discover products from the world's most trusted and innovative
                  brands
                </p>

                <div className="bg-gray-50 rounded-lg p-8">
                  <p className="text-gray-600">
                    Unable to load brands at the moment. Please try again later.
                  </p>
                </div>
              </div>
            </div>
          </main>
        </div>
      );
    }

    const brands = brandsResponse.data.brands;

    return (
      <div className="min-h-screen">
        <main className="py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Brands", href: "/brands" },
              ]}
            />

            <div className="mt-8">
              <div className="text-center mb-12">
                <h1 className="text-3xl font-bold text-foreground mb-4">
                  Our Brands
                </h1>
                <p className="text-base text-muted-foreground max-w-2xl mx-auto">
                  Discover products from the world's most trusted and innovative
                  brands
                </p>
              </div>

              {brands.length === 0 ? (
                <div className="text-center py-12">
                  <div className="bg-gray-50 rounded-lg p-8">
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">
                      No Brands Available
                    </h3>
                    <p className="text-gray-500">
                      We're working on adding more brands. Please check back
                      soon!
                    </p>
                  </div>
                </div>
              ) : (
                <BrandsFilter brands={brands} />
              )}
            </div>
          </div>
        </main>
      </div>
    );
  } catch (error) {
    console.error("Error in BrandsContent:", error);
    return (
      <div className="min-h-screen">
        <main className="py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Brands", href: "/brands" },
              ]}
            />

            <div className="mt-8 text-center">
              <h1 className="text-4xl font-bold text-foreground mb-4">
                Our Brands
              </h1>
              <div className="bg-red-50 border border-red-200 rounded-lg p-8">
                <p className="text-red-600">
                  Something went wrong while loading brands. Please try again
                  later.
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }
}

export default function BrandsPage() {
  return (
    <Suspense fallback={<BrandsSkeleton />}>
      <BrandsContent />
    </Suspense>
  );
}
