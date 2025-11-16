import Link from "next/link";
import { Suspense } from "react";
import { unstable_noStore as noStore } from "next/cache";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

// --- Data Fetching & Types (Unchanged) ---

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
  feature_product_3?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface HeroSectionResponse {
  success: boolean;
  data: {
    hero_sections: HeroSectionData[];
    // ... other properties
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

// --- SKELETON & CARD COMPONENTS ---

function ProductBannerSkeleton() {
  return (
    <div className="relative aspect-[16/8] md:aspect-[16/7] bg-gray-200 rounded-2xl overflow-hidden animate-pulse">
      <div className="absolute inset-0 flex flex-col justify-center p-6 md:p-10 lg:p-12">
        <div className="max-w-md">
          <div className="h-6 w-28 bg-gray-300 rounded-full mb-4"></div>
          <div className="h-10 w-full bg-gray-300 rounded mb-3"></div>
          <div className="h-8 w-3/4 bg-gray-300 rounded mb-8"></div>
          <div className="h-12 w-36 bg-gray-300 rounded-full"></div>
        </div>
      </div>
    </div>
  );
}

function FeaturedProductBannerCard({ product }: { product: Product }) {
  const image = product.images?.[0];
  const hasSpecialPrice =
    product.special_price && product.special_price < product.regular_price;

  return (
    <Link href={`/products/${product.slug}`} className="block group">
      <div className="relative aspect-[16/8] md:aspect-[16/7] bg-gray-100 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300">
        {image ? (
          <Image
            src={image}
            alt={product.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            sizes="(max-width: 1023px) 100vw, 50vw"
          />
        ) : (
          <div className="w-full h-full bg-gray-200" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center p-6 md:p-10 lg:p-12">
          <div className="max-w-md">
            {hasSpecialPrice && (
              <span className="inline-block bg-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-full mb-4 shadow-md">
                Only This Week
              </span>
            )}
            <h3 className="text-2xl md:text-4xl font-extrabold text-white mb-2 shadow-black [text-shadow:_2px_2px_4px_var(--tw-shadow-color)] line-clamp-2">
              {product.title}
            </h3>
            <p className="text-sm md:text-base text-gray-200 mb-6 md:mb-8 [text-shadow:_1px_1px_2px_#000]">
              Feed your family the best.
            </p>
            <div className="inline-flex items-center gap-2 bg-white text-gray-900 font-bold py-2.5 px-6 rounded-full shadow-lg group-hover:bg-gray-200 transition-colors">
              <span>Shop Now</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

// --- FEATURED PRODUCTS SECTION ---

async function FeaturedProductsSection({
  heroSection,
}: {
  heroSection: HeroSectionData;
}) {
  const product1Promise = heroSection.feature_product_1
    ? getProduct(heroSection.feature_product_1)
    : Promise.resolve(null);
  const product2Promise = heroSection.feature_product_2
    ? getProduct(heroSection.feature_product_2)
    : Promise.resolve(null);
  const product3Promise = heroSection.feature_product_3
    ? getProduct(heroSection.feature_product_3)
    : Promise.resolve(null);

  const [product1, product2, product3] = await Promise.all([
    product1Promise,
    product2Promise,
    product3Promise,
  ]);

  const validProducts = [product1, product2, product3].filter(
    (p): p is Product => p !== null
  );

  if (validProducts.length === 0) {
    return null;
  }

  return (
    // This container now just handles horizontal padding. Spacing is controlled by parent.
    <div className="w-full px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div
          className={`grid gap-6 md:gap-8 ${
            validProducts.length === 1
              ? "grid-cols-1 max-w-4xl mx-auto"
              : validProducts.length === 2
              ? "grid-cols-1 lg:grid-cols-2"
              : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {validProducts.map((product) => (
            <FeaturedProductBannerCard key={product._id} product={product} />
          ))}
        </div>
      </div>
    </div>
  );
}

// --- MAIN HERO SECTION COMPONENT (CORRECTED) ---

export async function HeroSection() {
  const heroSection = await getActiveHeroSection();

  if (!heroSection) {
    return null;
  }

  const hasFeaturedProducts =
    heroSection.feature_product_1 ||
    heroSection.feature_product_2 ||
    heroSection.feature_product_3;

  return (
    <section className="w-full bg-gray-50">
      {/* Hero Banner */}
      <div className="w-full bg-gray-100 pt-4">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative w-full h-[300px] sm:h-[400px] md:h-[500px] lg:h-[calc(100vh-10rem)] max-h-[700px] rounded-2xl overflow-hidden shadow-md">
            <Image
              src={heroSection.banner_image || "/placeholder.svg"}
              fill
              alt="Hero Banner"
              className="object-cover"
              loading="eager"
              priority
              sizes="100vw"
            />
          </div>
        </div>
      </div>

      {/* Featured Products Section with controlled spacing */}
      {hasFeaturedProducts && (
        <div className="py-16 md:py-20">
          <Suspense
            fallback={
              // Fallback now also sits within a spaced container
              <div className="w-full px-4 sm:px-6">
                <div className="max-w-7xl mx-auto">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                    <ProductBannerSkeleton />
                    <ProductBannerSkeleton />
                    <ProductBannerSkeleton />
                  </div>
                </div>
              </div>
            }
          >
            <FeaturedProductsSection heroSection={heroSection} />
          </Suspense>
        </div>
      )}
    </section>
  );
}
