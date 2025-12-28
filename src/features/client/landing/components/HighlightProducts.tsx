import Link from "next/link";
import { Suspense } from "react";
import { unstable_noStore as noStore } from "next/cache";
import { getFullUrl } from "@/lib/uploadToCloud";

// Types for API data (shared with server component)
interface Product {
  _id: string;
  title: string;
  slug: string;
  images: string[];
  regular_price: number;
  special_price?: number;
}

interface HighlightProduct {
  _id: string;
  display_order: number;
  product: Product;
}

interface HighlightProductType {
  _id: string;
  title: string;
  title_color: string;
  display_order: number;
  max_products: number;
  products: HighlightProduct[];
}

// Data fetcher (server-side, disables caching for freshness)
async function fetchHighlightProducts(): Promise<HighlightProductType[]> {
  noStore();
  try {
    const res = await fetch(`${process.env.BASE_URL}/api/highlight-products`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.status) return [];
    const raw: HighlightProductType[] = json.data || [];
    return raw;
  } catch (e) {
    console.error("Failed to fetch highlight products (server):", e);
    return [];
  }
}

// Skeleton shown while inner content is loading (streaming fallback)
function HighlightProductsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-5 py-4 border-b-2 border-gray-200">
            <div className="h-6 bg-gray-300 rounded animate-pulse w-3/4" />
          </div>
          <div className="p-4 space-y-4">
            {Array.from({ length: 3 }).map((_, productIndex) => (
              <div key={productIndex} className="flex items-center space-x-4">
                <div className="w-20 h-20 bg-gray-300 rounded-lg animate-pulse flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-300 rounded animate-pulse" />
                  <div className="h-4 bg-gray-300 rounded animate-pulse w-2/3" />
                  <div className="h-5 bg-gray-300 rounded animate-pulse w-20" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Inner content component that renders the grid
function HighlightProductsGrid({
  highlightTypes,
}: {
  highlightTypes: HighlightProductType[];
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
      {highlightTypes.map((highlightType) => (
        <div
          key={highlightType._id}
          className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
        >
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-5 py-4 border-b-2 border-gray-200">
            <h3
              className={`font-bold text-base lg:text-lg ${highlightType.title_color} tracking-wide flex items-center gap-2`}
            >
              <span
                className={`w-1.5 h-6 ${highlightType.title_color.replace(
                  "text-",
                  "bg-"
                )} rounded-full`}
              ></span>
              {highlightType.title}
            </h3>
          </div>

          <div className="p-4 space-y-3">
            {highlightType.products
              .sort((a, b) => a.display_order - b.display_order)
              .map((highlightProduct, productIndex) => (
                <ProductCard
                  key={highlightProduct._id}
                  product={highlightProduct.product}
                  isFirst={productIndex === 0}
                />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export async function HighlightProducts() {
  // Fetch highlight products
  const highlightTypes = await fetchHighlightProducts();

  // Don't render the section if there are no highlight products
  if (highlightTypes.length === 0) {
    return null;
  }

  return (
    <section className="py-8 lg:py-12 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="mb-8">
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
            Featured Collections
          </h2>
          <p className="text-gray-600 text-sm lg:text-base">
            Discover our handpicked products just for you
          </p>
        </div>
        <Suspense fallback={<HighlightProductsSkeleton />}>
          <HighlightProductsGrid highlightTypes={highlightTypes} />
        </Suspense>
      </div>
    </section>
  );
}

// ProductCard (pure server component)
interface ProductCardProps {
  product: Product;
  isFirst: boolean; // retained for potential styling (e.g., highlight first product)
}

function ProductCard({ product, isFirst }: ProductCardProps) {
  const formatPrice = (price: number) => `৳${price.toLocaleString()}`;

  const isDiscounted =
    product.special_price && product.special_price < product.regular_price;

  const displayPrice = isDiscounted
    ? formatPrice(product.special_price!)
    : formatPrice(product.regular_price);

  const productImage =
    product.images && product.images.length > 0
      ? product.images[0]
      : "/placeholder.jpg";

  const discountPercentage = isDiscounted
    ? Math.round(
        ((product.regular_price - product.special_price!) /
          product.regular_price) *
          100
      )
    : 0;

  return (
    <Link href={`/products/${product.slug}`} className="block group">
      <div
        className={`flex items-center space-x-4 hover:bg-blue-50 rounded-lg p-3 transition-all duration-200 border border-transparent hover:border-blue-200 hover:shadow-md ${
          isFirst ? "bg-blue-50/30" : "bg-white"
        }`}
      >
        <div className="flex-shrink-0 relative">
          <div className="relative overflow-hidden rounded-lg border-2 border-gray-100 group-hover:border-blue-300 transition-all">
            <img
              src={getFullUrl(productImage)}
              alt={product.title}
              className="w-20 h-20 lg:w-24 lg:h-24 object-cover group-hover:scale-110 transition-transform duration-300"
              loading="lazy"
            />
            {isDiscounted && discountPercentage > 0 && (
              <div className="absolute top-1 right-1 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                -{discountPercentage}%
              </div>
            )}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm lg:text-base font-semibold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors leading-snug mb-2">
            {product.title}
          </h4>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-base lg:text-lg font-bold text-blue-600">
              {displayPrice}
            </span>
            {isDiscounted && (
              <span className="text-xs lg:text-sm text-gray-400 line-through">
                {formatPrice(product.regular_price)}
              </span>
            )}
          </div>
          {isFirst && (
            <div className="mt-2 inline-flex items-center text-xs text-blue-600 font-medium">
              <span className="mr-1">⭐</span>
              Top Pick
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

export default HighlightProducts;
