import Link from "next/link";
import { Suspense } from "react";
import { formatCurrency } from "@/utils/formatCurrency";
import { unstable_noStore as noStore } from "next/cache";
import Image from "next/image";
import { ShoppingCart, Eye } from "lucide-react";

interface Product {
  _id: string;
  title: string;
  slug: string;
  images: string[];
  regular_price: number;
  special_price?: number;
  status: string;
}

interface HeroSectionData {
  _id: string;
  banner_image: string;
  feature_product_1?: string;
  feature_product_2?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface HeroSectionResponse {
  success: boolean;
  data: {
    hero_sections: HeroSectionData[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      status: string | null;
    };
  };
  timestamp: string;
}

async function getActiveHeroSection(): Promise<HeroSectionData | null> {
  noStore();
  try {
    const res = await fetch(
      `${
        process.env.NEXT_PUBLIC_BASE_URL || ""
      }/api/admin/hero-section?status=active&limit=1`,
      {
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const json: HeroSectionResponse = await res.json();
    return json.success && json.data.hero_sections.length
      ? json.data.hero_sections[0]
      : null;
  } catch (e) {
    console.error("Failed to fetch hero section (server):", e);
    return null;
  }
}

async function getProduct(productId: string): Promise<Product | null> {
  try {
    const res = await fetch(
      `${
        process.env.NEXT_PUBLIC_BASE_URL || ""
      }/api/admin/products/${productId}`,
      {
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const json = await res.json();

    if (!json.success || !json.data) return null;

    const raw = json.data;
    const product: Product = {
      _id: raw._id,
      title: raw.title,
      slug: raw.slug,
      images: Array.isArray(raw.images) ? raw.images : [],
      regular_price: raw.regular_price,
      special_price: raw.special_price,
      status: raw.status,
    };
    return product;
  } catch (e) {
    console.error("Failed to fetch product (server):", e);
    return null;
  }
}

function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-lg overflow-hidden border border-gray-200 shadow-sm">
      <div className="relative w-full aspect-square bg-gray-200 animate-pulse" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-gray-200 rounded animate-pulse" />
        <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse" />
        <div className="flex items-center gap-2">
          <div className="h-6 bg-gray-200 rounded w-20 animate-pulse" />
          <div className="h-4 bg-gray-200 rounded w-16 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

function getDiscountPercentage(regular: number, special?: number) {
  if (!special || special >= regular) return 0;
  return Math.round(((regular - special) / regular) * 100);
}

async function FeaturedProductCard({
  productPromise,
}: {
  productPromise: Promise<Product | null>;
}) {
  const product = await productPromise;
  if (!product) return null;

  const discount = getDiscountPercentage(
    product.regular_price,
    product.special_price
  );
  const image = product.images?.[0];

  return (
    <div className="group bg-white rounded-lg overflow-hidden border border-gray-200 hover:border-primary/50 shadow-sm hover:shadow-xl transition-all duration-300">
      {/* Product Image */}
      <Link href={`/products/${product.slug}`}>
        <div className="relative w-full aspect-square overflow-hidden bg-gray-50">
          {image ? (
            <Image
              src={image}
              alt={product.title}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-110"
              loading="lazy"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <span className="text-gray-400 text-sm">No Image</span>
            </div>
          )}

          {/* Discount Badge */}
          {discount > 0 && (
            <div className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-md shadow-lg z-10">
              -{discount}%
            </div>
          )}

          {/* Quick Action Buttons - Show on Hover */}
          {/* <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
            <button
              className="bg-white p-2.5 rounded-full shadow-lg hover:bg-primary hover:text-white transition-all duration-200"
              aria-label="Quick view"
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              className="bg-white p-2.5 rounded-full shadow-lg hover:bg-primary hover:text-white transition-all duration-200"
              aria-label="Add to cart"
            >
              <ShoppingCart className="w-4 h-4" />
            </button>
          </div> */}
        </div>
      </Link>

      {/* Product Info */}
      <div className="p-4">
        <Link href={`/products/${product.slug}`}>
          <h3 className="font-medium text-gray-800 mb-2 line-clamp-2 min-h-[3rem] group-hover:text-primary transition-colors duration-200">
            {product.title}
          </h3>
        </Link>

        {/* Price Section */}
        <div className="flex items-center gap-2 flex-wrap mt-3">
          {product.special_price ? (
            <>
              <span className="text-xl font-bold text-primary">
                {formatCurrency(product.special_price)}
              </span>
              <span className="text-sm text-gray-400 line-through">
                {formatCurrency(product.regular_price)}
              </span>
            </>
          ) : (
            <span className="text-xl font-bold text-gray-800">
              {formatCurrency(product.regular_price)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

async function FeaturedProductsSection({
  heroSection,
}: {
  heroSection: HeroSectionData;
}) {
  const product1 = heroSection.feature_product_1
    ? await getProduct(heroSection.feature_product_1)
    : null;
  const product2 = heroSection.feature_product_2
    ? await getProduct(heroSection.feature_product_2)
    : null;

  const hasValidProducts = product1 || product2;

  if (!hasValidProducts) {
    return null;
  }

  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-8">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            Featured Products
          </h2>
          <div className="w-20 h-1 bg-primary mx-auto mb-3"></div>
          <p className="text-gray-600 text-lg">
            Handpicked selections just for you
          </p>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {product1 && (
            <FeaturedProductCard productPromise={Promise.resolve(product1)} />
          )}
          {product2 && (
            <FeaturedProductCard productPromise={Promise.resolve(product2)} />
          )}
        </div>
      </div>
    </div>
  );
}

export async function HeroSection() {
  const heroSection = await getActiveHeroSection();

  if (!heroSection) {
    return null;
  }

  const product1 = heroSection.feature_product_1
    ? await getProduct(heroSection.feature_product_1)
    : null;
  const product2 = heroSection.feature_product_2
    ? await getProduct(heroSection.feature_product_2)
    : null;

  const hasValidProducts = product1 || product2;

  return (
    <section className="w-full">
      {/* Hero Banner */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="relative w-full h-[300px] sm:h-[400px] lg:h-[500px] rounded-xl overflow-hidden shadow-lg group">
            <Image
              src={heroSection.banner_image || "/placeholder.svg"}
              fill
              alt="Hero Banner"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              loading="eager"
              priority
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
          </div>
        </div>
      </div>

      {/* Featured Products Section */}
      {hasValidProducts && (
        <Suspense
          fallback={
            <div className="w-full py-12 px-4 sm:px-6 lg:px-8 bg-gray-50">
              <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <ProductCardSkeleton />
                  <ProductCardSkeleton />
                </div>
              </div>
            </div>
          }
        >
          <FeaturedProductsSection heroSection={heroSection} />
        </Suspense>
      )}
    </section>
  );
}