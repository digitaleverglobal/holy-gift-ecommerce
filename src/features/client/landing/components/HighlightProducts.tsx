import Link from "next/link";
import { Suspense } from "react";
import { unstable_noStore as noStore } from "next/cache";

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
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL || ""}/api/highlight-products`,
      { cache: "no-store" }
    );
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.status) return [];
    const raw: HighlightProductType[] = json.data || [];
    // Filter out any "Best Deal" sections (case-insensitive)
    return raw.filter(
      (item) => !item.title.toLowerCase().includes("best deal")
    );
  } catch (e) {
    console.error("Failed to fetch highlight products (server):", e);
    return [];
  }
}

// Skeleton shown while inner content is loading (streaming fallback)
function HighlightProductsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm"
        >
          <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
            <div className="h-4 bg-gray-300 rounded animate-pulse" />
          </div>
          <div className="p-4 space-y-3">
            {Array.from({ length: 3 }).map((_, productIndex) => (
              <div key={productIndex} className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gray-300 rounded animate-pulse" />
                <div className="flex-1">
                  <div className="h-3 bg-gray-300 rounded animate-pulse mb-2" />
                  <div className="h-4 bg-gray-300 rounded animate-pulse w-16" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Inner content component that actually fetches & renders
async function HighlightProductsContent() {
  const highlightTypes = await fetchHighlightProducts();

  if (highlightTypes.length === 0) {
    return (
      <div className="text-center text-gray-500 col-span-full">
        <p>No highlight products configured.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
      {highlightTypes.map((highlightType) => (
        <div
          key={highlightType._id}
          className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm"
        >
          <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
            <h3
              className={`font-bold text-sm ${highlightType.title_color} tracking-wide`}
            >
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
  // Render a shell immediately; inner content streams when ready
  return (
    <section className="py-12">
      <div className="container mx-auto px-4">
        <Suspense fallback={<HighlightProductsSkeleton />}>
          <HighlightProductsContent />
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

function ProductCard({ product }: ProductCardProps) {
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

  return (
    <Link href={`/products/${product.slug}`} className="block group">
      <div className="flex items-center space-x-3 hover:bg-gray-50 rounded-md p-2 transition-colors duration-200">
        <div className="flex-shrink-0">
          <img
            src={productImage}
            alt={product.title}
            className="w-12 h-12 object-cover rounded border border-gray-200"
            loading="lazy"
          />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-medium text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors leading-tight">
            {product.title}
          </h4>
          <div className="mt-1">
            <span className="text-sm font-bold text-blue-600">
              {displayPrice}
            </span>
            {isDiscounted && (
              <span className="text-xs text-gray-400 line-through ml-2">
                {formatPrice(product.regular_price)}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

export default HighlightProducts;
