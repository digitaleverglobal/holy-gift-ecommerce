import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Suspense } from "react";
import { unstable_noStore as noStore } from "next/cache";
import { getFullUrl } from "@/lib/uploadToCloud";

// Types
interface Category {
  _id: string;
  slug: string;
  title: string;
  short_description?: string;
  description?: string;
  image_url?: string;
}
interface Product {
  _id: string;
  title: string;
  images: string[];
  slug: string;
  regular_price: number;
  special_price?: number;
}

// Fetch helpers
async function fetchCategories(): Promise<Category[]> {
  noStore();
  try {
    const res = await fetch(
      `${
        process.env.NEXT_PUBLIC_BASE_URL || ""
      }/api/admin/category?status=active`,
      { cache: "no-store" }
    );
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !json.data?.categories) return [];
    return json.data.categories as Category[];
  } catch (e) {
    console.error("Failed to fetch categories (server):", e);
    return [];
  }
}

async function fetchProductsForCategory(
  categoryId: string
): Promise<Product[]> {
  try {
    const res = await fetch(
      `${
        process.env.NEXT_PUBLIC_BASE_URL || ""
      }/api/admin/products?category_id=${categoryId}&limit=3&status=active`,
      { cache: "no-store" }
    );
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !json.data?.products) return [];
    return json.data.products as Product[];
  } catch (e) {
    console.error(`Failed to fetch products for category ${categoryId}:`, e);
    return [];
  }
}

// Skeleton for streaming fallback
function CategoriesSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      {Array.from({ length: 2 }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border bg-white p-6 space-y-4 animate-pulse"
        >
          <div className="h-48 w-full bg-gray-200 rounded-lg" />
          <div className="h-6 w-40 bg-gray-200 rounded" />
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 3 }).map((_, j) => (
              <div key={j} className="aspect-square bg-gray-200 rounded" />
            ))}
          </div>
          <div className="h-10 w-full bg-gray-200 rounded" />
        </div>
      ))}
    </div>
  );
}

// Inner async content — fetched server-side & streamed
async function CategoriesContent() {
  const categories = await fetchCategories();

  if (categories.length === 0) {
    return (
      <div className="text-center py-20 col-span-full text-muted-foreground">
        No categories available at the moment.
      </div>
    );
  }

  // Kick off product fetches in parallel (do not await sequentially)
  const productPromises = categories.map((c) =>
    fetchProductsForCategory(c._id)
  );
  const productsResults = await Promise.all(productPromises);
  const categoryProducts: Record<string, Product[]> = {};
  categories.forEach((c, idx) => {
    categoryProducts[c._id] = productsResults[idx];
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      {categories.map((category) => {
        const featuredProducts = categoryProducts[category._id] || [];
        return (
          <div
            key={category._id}
            className="group overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 rounded-xl bg-white"
          >
            <Card className="group overflow-hidden border-0 shadow-none py-0">
              <CardContent className="p-0">
                <div className="relative overflow-hidden">
                  <img
                    src={getFullUrl(category.image_url || "/placeholder.svg")}
                    alt={category.title}
                    className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <h2 className="text-2xl font-bold text-white mb-2">
                      {category.title}
                    </h2>
                    <p className="text-white/80 text-sm">
                      {featuredProducts.length > 0
                        ? `${featuredProducts.length} products available`
                        : "No products yet"}
                    </p>
                  </div>
                </div>
                <div className="p-6">
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-foreground mb-3">
                      Featured Products
                    </h3>
                    {featuredProducts.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {featuredProducts.map((product) => (
                          <Link
                            key={product._id}
                            href={`/products/${product.slug}`}
                          >
                            <div className="aspect-square rounded-lg overflow-hidden bg-muted hover:opacity-80 transition-opacity">
                              <img
                                src={getFullUrl(
                                  product.images?.[0] || "/placeholder.svg"
                                )}
                                alt={product.title}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <p className="text-sm">No products found</p>
                      </div>
                    )}
                  </div>
                  {featuredProducts.length > 0 && (
                    <Button asChild className="w-full group">
                      <Link href={`/categories/${category.slug}`}>
                        Shop {category.title}
                        <ArrowRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        );
      })}
    </div>
  );
}

// Public component (server)
export async function CategoriesGrid() {
  return (
    <Suspense fallback={<CategoriesSkeleton />}>
      <CategoriesContent />
    </Suspense>
  );
}

export default CategoriesGrid;
