import Link from "next/link";
import { Suspense } from "react";
import { formatCurrency } from "@/utils/formatCurrency";
import { unstable_noStore as noStore } from "next/cache";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";

interface Product {
  _id: string;
  title: string;
  slug: string;
  images: string[];
  regular_price: number;
  special_price?: number;
  status: string;
  is_campaigned_product: boolean;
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
      is_campaigned_product: raw.is_campaigned_product,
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
      <div className="w-full h-[500px] bg-muted rounded-md animate-pulse" />
    </div>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="bg-card rounded-md p-4 my-2 border border-border shadow-sm">
      <div className="flex items-center space-x-4">
        {/* Image skeleton */}
        <div className="w-20 h-20 bg-muted rounded-xl animate-pulse" />
        <div className="flex-1 min-w-0 space-y-2">
          {/* Title skeleton */}
          <div className="h-5 bg-muted rounded animate-pulse" />
          <div className="h-4 bg-muted rounded w-3/4 animate-pulse" />
          {/* Price skeleton */}
          <div className="flex items-center space-x-2">
            <div className="h-6 bg-muted rounded w-16 animate-pulse" />
            <div className="h-4 bg-muted rounded w-12 animate-pulse" />
            <div className="h-5 bg-muted rounded-full w-10 animate-pulse" />
          </div>
        </div>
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
      <div className="bg-card rounded-md p-6 h-40 flex items-center justify-center border border-border shadow-sm">
        <p className="text-muted-foreground">No featured product</p>
      </div>
    );
  }

  const getDiscountPercentage = (regular: number, special?: number) => {
    if (!special || special >= regular) return 0;
    return Math.round(((regular - special) / regular) * 100);
  };

  const image = product.images?.[0];
  return (
    <Link
      href={`${
        product.is_campaigned_product
          ? `/product/${product.slug}`
          : `/products/${product.slug}`
      }`}
    >
      <div className="group bg-card rounded-md px-4 py-3 mb-2 border border-border shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer hover:scale-[1.02] hover:border-primary/20">
        <div className="flex items-center space-x-4">
          {image && (
            <div className="relative overflow-hidden rounded-xl">
              <img
                src={getFullUrl(image)}
                alt={product.title}
                className="w-20 h-20 object-cover transition-transform duration-300 group-hover:scale-110"
                loading="lazy"
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-card-foreground line-clamp-2 text-md mb-2 group-hover:text-primary transition-colors">
              {product.title}
            </h3>
            <div className="flex flex-wrap items-center space-x-2">
              {product.special_price ? (
                <>
                  <span className="text-md font-bold text-primary">
                    {formatCurrency(product.special_price)}
                  </span>
                  <span className="text-sm text-muted-foreground line-through">
                    {formatCurrency(product.regular_price)}
                  </span>
                  <span className="text-xs bg-destructive text-white px-2 py-1 rounded-full font-medium">
                    {getDiscountPercentage(
                      product.regular_price,
                      product.special_price
                    )}
                    % OFF
                  </span>
                </>
              ) : (
                <span className="text-xl font-bold text-primary">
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

async function FeaturedProductsSection({
  heroSection,
}: {
  heroSection: HeroSectionData;
}) {
  // Fetch products to check if they actually exist
  const product1 = heroSection.feature_product_1
    ? await getProduct(heroSection.feature_product_1)
    : null;
  const product2 = heroSection.feature_product_2
    ? await getProduct(heroSection.feature_product_2)
    : null;
  const product3 = heroSection.feature_product_3
    ? await getProduct(heroSection.feature_product_3)
    : null;

  // Only show section if at least one product exists
  const hasValidProducts = product1 || product2 || product3;

  if (!hasValidProducts) {
    return null;
  }

  return (
    <div className="">
      <div className="text-center lg:text-left">
        <h2 className="text-xl text-center bg-amber-50/60 font-semibold text-foreground mb-1">
          🛒 Discover our top picks
        </h2>
      </div>
      {product1 && (
        <FeaturedProductCard productPromise={Promise.resolve(product1)} />
      )}
      {product2 && (
        <FeaturedProductCard productPromise={Promise.resolve(product2)} />
      )}
      {product3 && (
        <FeaturedProductCard productPromise={Promise.resolve(product3)} />
      )}
    </div>
  );
}

export async function HeroSection() {
  const heroSection = await getActiveHeroSection();

  if (!heroSection) {
    return;
  }

  // Check if products actually exist by fetching them
  const product1 = heroSection.feature_product_1
    ? await getProduct(heroSection.feature_product_1)
    : null;
  const product2 = heroSection.feature_product_2
    ? await getProduct(heroSection.feature_product_2)
    : null;
  const product3 = heroSection.feature_product_3
    ? await getProduct(heroSection.feature_product_3)
    : null;

  const hasValidProducts = product1 || product2 || product3;

  return (
    <section>
      <div className="w-full mx-auto px-4 py-6 md:pb-16 md:px-0 ">
        <div
          className={`grid grid-cols-1 gap-8 ${
            hasValidProducts ? "lg:grid-cols-3" : ""
          }`}
        >
          {/* Main Banner */}
          <div className={hasValidProducts ? "lg:col-span-2" : "w-full"}>
            <div className="relative w-full h-fit rounded-md overflow-hidden bg-muted shadow-none border border-slate-300 group">
              <Image
                src={heroSection.banner_image || "/placeholder.svg"}
                height={500}
                width={1000}
                alt="Hero Banner"
                className="w-full h-fit object-contain transition-transform duration-700"
                loading="eager"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </div>
          </div>

          {/* Featured Products Section */}
          {hasValidProducts && (
            <Suspense
              fallback={
                <div className="space-y-6">
                  <ProductCardSkeleton />
                  <ProductCardSkeleton />
                  <ProductCardSkeleton />
                </div>
              }
            >
              <FeaturedProductsSection heroSection={heroSection} />
            </Suspense>
          )}
        </div>
      </div>
    </section>
  );
}
