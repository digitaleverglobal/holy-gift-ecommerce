import React, { Suspense } from "react";
import { ChevronRight, Package, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";
import { formatCurrency } from "@/utils/formatCurrency";
import { getFullUrl } from "@/lib/uploadToCloud";

export interface ICategory {
  _id: string;
  title: string;
  slug: string;
  short_description: string;
  parent_category: string | null;
  description: string;
  image_url: string;
  productCount: number;
}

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

async function getProduct(productId: string): Promise<Product | null> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || ""}/products/${productId}`,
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

async function getCategories(): Promise<ICategory[]> {
  noStore();
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/admin/category`
    );

    if (!res.ok) return [];
    const json = await res.json();

    return json.success ? json.data.categories : [];
  } catch (e) {
    console.error("Failed to fetch categories:", e);
    return [];
  }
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
    console.error("Failed to fetch hero section:", e);
    return null;
  }
}

function CategoryListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center space-x-3 p-3">
          <div className="w-12 h-12 bg-gray-300 rounded-lg animate-pulse" />
          <div className="flex-1">
            <div className="h-4 bg-gray-300 rounded animate-pulse mb-2" />
            <div className="h-3 bg-gray-300 rounded w-2/3 animate-pulse" />
          </div>
          <div className="w-4 h-4 bg-gray-300 rounded animate-pulse" />
        </div>
      ))}
    </div>
  );
}

function BannerSkeleton() {
  return (
    <div className="w-full h-[400px] md:h-[500px] bg-gray-300 animate-pulse" />
  );
}

function CategoryListDisplay({ categories }: { categories: ICategory[] }) {
  if (!categories.length) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <Package className="w-12 h-12 text-gray-600 mb-3" />
        <p className="text-gray-600">No categories available</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto custom-scrollbar-modern">
      <div className="space-y-1 pr-2">
        {categories.map((category) => (
          <Link
            key={category._id}
            href={`/categories/${category.slug}`}
            className="group flex items-center space-x-3 p-3 rounded-lg  hover:bg-gray-100/50 transition-all duration-200 border border-b hover:border-gray-300 hover:shadow-sm"
          >
            <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-200 flex-shrink-0">
              <Image
                src={getFullUrl(category.image_url) || "/placeholder.svg"}
                alt={category.title}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-200"
                sizes="48px"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-gray-800 group-hover:text-amber-600 transition-colors truncate">
                {category.title}
              </h3>
              <div
                className="text-sm text-gray-600 line-clamp-1 overflow-hidden"
                dangerouslySetInnerHTML={{
                  __html: String(category.description || ""),
                }}
              />
            </div>
            <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-amber-600 group-hover:translate-x-1 transition-all duration-200" />
          </Link>
        ))}
      </div>
    </div>
  );
}

function FeaturedProductCard({ product }: { product: Product }) {
  const getDiscountPercentage = (regular: number, special?: number) => {
    if (!special || special >= regular) return 0;
    return Math.round(((regular - special) / regular) * 100);
  };

  const image = product.images?.[0];

  return (
    <Link href={`/products/${product.slug}`}>
      <div className="group bg-white/90 backdrop-blur-sm rounded-lg p-3 border border-gray-300 hover:border-amber-500 hover:shadow-md transition-all duration-300 cursor-pointer">
        <div className="flex items-center space-x-3">
          <div className="relative overflow-hidden rounded-lg flex-shrink-0 w-16 h-16 bg-gray-100 flex items-center justify-center">
            {image ? (
              <Image
                src={getFullUrl(image)}
                alt={product.title}
                width={64}
                height={64}
                className="object-cover w-full h-full transition-transform duration-300 group-hover:scale-110"
                loading="lazy"
              />
            ) : (
              <Package className="w-6 h-6 text-gray-300" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-gray-800 line-clamp-2 text-sm mb-1 group-hover:text-amber-600 transition-colors">
              {product.title}
            </h3>
            <div className="flex flex-wrap items-center space-x-2">
              {product.special_price ? (
                <>
                  <span className="text-sm font-bold text-amber-600">
                    {formatCurrency(product.special_price)}
                  </span>
                  <span className="text-xs text-gray-500 line-through">
                    {formatCurrency(product.regular_price)}
                  </span>
                  <span className="text-xs bg-red-500 text-white px-1.5 py-0.5 rounded-full font-medium">
                    {getDiscountPercentage(
                      product.regular_price,
                      product.special_price
                    )}
                    % OFF
                  </span>
                </>
              ) : (
                <span className="text-sm font-bold text-amber-600">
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

function HeroBannerDisplay({
  heroSection,
  product1,
  product2,
  product3,
}: {
  heroSection: HeroSectionData | null;
  product1: Product | null;
  product2: Product | null;
  product3: Product | null;
}) {
  if (!heroSection) {
    return (
      <div className="w-full h-[400px] md:h-[500px] bg-gradient-to-br from-gray-700 to-gray-800 flex flex-col items-center justify-center text-center p-8">
        <div className="w-16 h-16 bg-amber-600 rounded-full flex items-center justify-center mb-4">
          <Package className="w-8 h-8 text-white" />
        </div>
        <h3 className="text-xl font-semibold text-gray-800 mb-2">
          Welcome to Our Store
        </h3>
        <p className="text-gray-600">Discover amazing products</p>
      </div>
    );
  }

  const hasProducts = product1 || product2 || product3;

  return (
    <div className="relative w-full h-auto md:h-[400px] group p-2 overflow-hidden">
      <Image
        src={getFullUrl(heroSection.banner_image) || "/placeholder.svg"}
        alt="Hero Banner"
        width={1200}
        height={400}
        className="w-full h-auto md:h-full object-cover rounded-lg"
        priority
        sizes="(max-width: 768px) 100vw, 60vw"
      />

      {hasProducts && (
        <div className="md:absolute md:bottom-0 left-0 md:left-6 right-0 md:right-6 z-10 px-4 md:px-0 mt-4 md:mt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {product1 && <FeaturedProductCard product={product1} />}
            {product2 && <FeaturedProductCard product={product2} />}
            {product3 && <FeaturedProductCard product={product3} />}
          </div>
        </div>
      )}
    </div>
  );
}

// Hero Section Component for Template2
export async function Template2HeroSection() {
  const heroSection = await getActiveHeroSection();
  const categories = await getCategories();

  // Check if products actually exist by fetching them
  const product1 = heroSection?.feature_product_1
    ? await getProduct(heroSection.feature_product_1)
    : null;
  const product2 = heroSection?.feature_product_2
    ? await getProduct(heroSection.feature_product_2)
    : null;
  const product3 = heroSection?.feature_product_3
    ? await getProduct(heroSection.feature_product_3)
    : null;

  return (
    <section>
      <div className="w-full mx-auto mb-4 md:mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 xl:grid-cols-4">
          {/* Left Side - Categories - Hidden on mobile */}
          <div className="hidden lg:block lg:col-span-1">
            <div className="bg-white border-r border-gray-300 h-[400px] flex flex-col">
              <div className="p-4 border-b border-gray-300">
                <h2 className="text-xl font-medium text-gray-800 flex items-center space-x-2">
                  <Package className="w-5 h-5 text-amber-600" />
                  <span>Categories</span>
                </h2>
                <p className="text-sm text-gray-600 mt-1">Browse by category</p>
              </div>
              <div className="flex-1 p-3 overflow-hidden">
                <Suspense fallback={<CategoryListSkeleton />}>
                  <CategoryListDisplay categories={categories} />
                </Suspense>
              </div>
            </div>
          </div>

          {/* Right Side - Banner - Full width on mobile */}
          <div className="col-span-1 lg:col-span-3">
            <div className="bg-white h-fit">
              <Suspense fallback={<BannerSkeleton />}>
                <HeroBannerDisplay
                  heroSection={heroSection}
                  product1={product1}
                  product2={product2}
                  product3={product3}
                />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
