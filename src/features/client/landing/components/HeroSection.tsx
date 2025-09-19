import Link from "next/link";
import { Suspense } from "react";
import { formatCurrency } from "@/utils/formatCurrency";
import { unstable_noStore as noStore } from "next/cache";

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
  noStore(); // disable caching for freshest content
  try {
    const res = await fetch(
      `${
        process.env.NEXT_PUBLIC_BASE_URL || ""
      }/api/admin/hero-section?status=active&limit=1`,
      {
        // Ensure no static caching; adjust revalidate if you want ISR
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
      { cache: "no-store" }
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

function BannerSkeleton() {
  return (
    <div className="lg:col-span-2">
      <div className="w-full h-[400px] bg-gray-200 rounded-lg animate-pulse" />
    </div>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="bg-gray-100 rounded-2xl p-6 h-32 flex items-center justify-center animate-pulse">
      <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
        Loading...
      </div>
    </div>
  );
}

async function FeaturedProductCard({
  productPromise,
}: {
  productPromise: Promise<Product | null>;
}) {
  const product = await productPromise;
  if (!product) {
    return (
      <div className="bg-gray-100 rounded-2xl p-6 h-32 flex items-center justify-center">
        <p className="text-gray-500">No featured product</p>
      </div>
    );
  }
  const image = product.images?.[0];
  return (
    <Link href={`/products/${product.slug}`}>
      <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
        <div className="flex items-center space-x-4">
          {image && (
            <img
              src={image}
              alt={product.title}
              className="w-16 h-16 object-cover rounded-lg"
              loading="lazy"
            />
          )}
          <div className="flex-1">
            <h3 className="font-semibold text-gray-800 line-clamp-2">
              {product.title}
            </h3>
            <div className="flex items-center space-x-2 mt-2">
              {product.special_price ? (
                <>
                  <span className="text-lg font-bold text-purple-600">
                    {formatCurrency(product.special_price)}
                  </span>
                  <span className="text-sm text-gray-500 line-through">
                    {formatCurrency(product.regular_price)}
                  </span>
                </>
              ) : (
                <span className="text-lg font-bold text-purple-600">
                  {formatCurrency(product.regular_price)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export async function HeroSection() {
  const heroSection = await getActiveHeroSection();

  if (!heroSection) {
    return (
      <section className="bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <p className="text-gray-500">No hero section available</p>
          </div>
        </div>
      </section>
    );
  }

  // Prepare product fetch promises (do not await yet for streaming via Suspense)
  const product1Promise = heroSection.feature_product_1
    ? getProduct(heroSection.feature_product_1)
    : Promise.resolve(null);
  const product2Promise = heroSection.feature_product_2
    ? getProduct(heroSection.feature_product_2)
    : Promise.resolve(null);

  return (
    <section className="bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Banner - Left Side */}
          <div className="lg:col-span-2">
            <div className="relative w-full h-[400px] rounded-lg overflow-hidden bg-gray-100">
              <img
                src={heroSection.banner_image}
                alt="Hero Banner"
                className="w-full h-full object-cover"
                loading="eager"
              />
            </div>
          </div>

          {/* Right Side (streamed) */}
          <div className="grid space-y-6">
            <Suspense fallback={<ProductCardSkeleton />}>
              {/* Feature product 1 */}
              <FeaturedProductCard productPromise={product1Promise} />
            </Suspense>
            <Suspense fallback={<ProductCardSkeleton />}>
              {/* Feature product 2 */}
              <FeaturedProductCard productPromise={product2Promise} />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}
