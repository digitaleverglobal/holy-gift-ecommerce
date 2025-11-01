import Link from "next/link";
import { Suspense } from "react";
import { formatCurrency } from "@/utils/formatCurrency";
import { unstable_noStore as noStore } from "next/cache";
import Image from "next/image";
import { ShoppingCart } from "lucide-react";
import SectionHeader from "./SectionHeader";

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
    <div className="bg-white rounded-lg overflow-hidden border border-gray-100">
      <div className="relative w-full aspect-square bg-gray-100 animate-pulse" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-gray-100 rounded animate-pulse" />
        <div className="h-4 bg-gray-100 rounded w-2/3 animate-pulse" />
        <div className="h-6 bg-gray-100 rounded w-1/3 animate-pulse" />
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
  variant = "vertical",
}: {
  productPromise: Promise<Product | null>;
  variant?: "vertical" | "overlay" | "bordered" | "minimal";
}) {
  const product = await productPromise;
  if (!product) return null;

  const discount = getDiscountPercentage(
    product.regular_price,
    product.special_price
  );
  const image = product.images?.[0];

  switch (variant) {
    case "vertical":
      return (
        <div className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100">
          <Link href={`/products/${product.slug}`} className="block">
            {/* Product Image */}
            <div className="relative w-full aspect-square overflow-hidden bg-gray-50">
              {image ? (
                <Image
                  src={image}
                  alt={product.title}
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-500"
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-gray-300 text-sm">No Image</span>
                </div>
              )}

              {/* Discount Badge */}
              {discount > 0 && (
                <div className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-md">
                  -{discount}% OFF
                </div>
              )}

              {/* Quick View Overlay */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <span className="text-white font-semibold bg-white/20 backdrop-blur-sm px-6 py-2 rounded-full border border-white/50">
                  Quick View
                </span>
              </div>
            </div>

            {/* Product Info */}
            <div className="p-5">
              <h3 className="text-base font-semibold text-gray-900 mb-3 line-clamp-2 min-h-[3rem] group-hover:text-primary transition-colors">
                {product.title}
              </h3>

              {/* Price Section */}
              {product.special_price ? (
                <div className="space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-primary">
                      {formatCurrency(product.special_price)}
                    </span>
                    <span className="text-sm text-gray-400 line-through">
                      {formatCurrency(product.regular_price)}
                    </span>
                  </div>
                  <p className="text-xs text-green-600 font-medium">
                    Save{" "}
                    {formatCurrency(
                      product.regular_price - product.special_price
                    )}
                  </p>
                </div>
              ) : (
                <span className="text-xl font-bold text-gray-900">
                  {formatCurrency(product.regular_price)}
                </span>
              )}
            </div>
          </Link>

          {/* Add to Cart Button */}
          <div className="px-5 pb-5">
            <button className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary/90 transition-colors duration-300 flex items-center justify-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              Add to Cart
            </button>
          </div>
        </div>
      );

    case "overlay":
      return (
        <Link href={`/products/${product.slug}`}>
          <div className="group bg-white rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-300">
            {/* Product Image */}
            <div className="relative w-full aspect-square overflow-hidden">
              {image ? (
                <Image
                  src={image}
                  alt={product.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-100">
                  <span className="text-gray-300">No Image</span>
                </div>
              )}

              {/* Discount Badge */}
              {discount > 0 && (
                <div className="absolute top-4 right-4 w-14 h-14 bg-red-500 rounded-full flex flex-col items-center justify-center text-white shadow-lg">
                  <span className="text-xs font-bold">-{discount}%</span>
                </div>
              )}
            </div>

            {/* Product Info - Overlay at Bottom (Fixed padding issue) */}
            <div className="relative -mt-14 mx-4 mb-4 bg-white rounded-xl shadow-lg p-4 transform group-hover:scale-105 transition-transform duration-300">
              <h3 className="text-sm font-semibold text-gray-900 mb-2 line-clamp-2 h-10">
                {product.title}
              </h3>

              <div className="flex items-center justify-between">
                {product.special_price ? (
                  <div className="flex flex-col">
                    <span className="text-lg font-bold text-primary">
                      {formatCurrency(product.special_price)}
                    </span>
                    <span className="text-xs text-gray-400 line-through">
                      {formatCurrency(product.regular_price)}
                    </span>
                  </div>
                ) : (
                  <span className="text-lg font-bold text-gray-900">
                    {formatCurrency(product.regular_price)}
                  </span>
                )}

                {/* <button className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center hover:scale-110 transition-transform">
                  <ShoppingCart className="w-4 h-4" />
                </button> */}
              </div>
            </div>
          </div>
        </Link>
      );

    case "bordered":
      return (
        <div className="group bg-white rounded-xl overflow-hidden border-2 border-gray-200 hover:border-primary transition-all duration-300">
          <Link href={`/products/${product.slug}`} className="block">
            {/* Product Image */}
            <div className="relative w-full aspect-square overflow-hidden bg-gray-50 p-6">
              {image ? (
                <Image
                  src={image}
                  alt={product.title}
                  fill
                  className="object-contain group-hover:scale-110 transition-transform duration-500 p-6"
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-gray-300 text-sm">No Image</span>
                </div>
              )}

              {/* Discount Corner Badge */}
              {discount > 0 && (
                <div className="absolute top-0 left-0">
                  <div className="bg-red-500 text-white text-xs font-bold px-4 py-2 rounded-br-xl">
                    -{discount}%
                  </div>
                </div>
              )}

              {/* Wishlist Icon */}
              <div className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <svg
                  className="w-4 h-4 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
              </div>
            </div>
          </Link>

          {/* Product Info */}
          <div className="p-5 border-t-2 border-gray-100">
            <Link href={`/products/${product.slug}`}>
              <h3 className="text-base font-semibold text-gray-900 mb-3 line-clamp-2 min-h-[3rem] group-hover:text-primary transition-colors">
                {product.title}
              </h3>
            </Link>

            {/* Price Section */}
            <div className="flex items-center justify-between mb-4">
              {product.special_price ? (
                <div className="flex flex-col">
                  <span className="text-xl font-bold text-primary">
                    {formatCurrency(product.special_price)}
                  </span>
                  <span className="text-xs text-gray-400 line-through">
                    {formatCurrency(product.regular_price)}
                  </span>
                </div>
              ) : (
                <span className="text-xl font-bold text-gray-900">
                  {formatCurrency(product.regular_price)}
                </span>
              )}

              {/* Rating Stars (Optional) */}
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <svg
                    key={i}
                    className="w-4 h-4 text-yellow-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
            </div>

            {/* Add to Cart Button */}
            <button className="w-full bg-gray-900 text-white py-3 rounded-lg font-medium hover:bg-primary transition-colors duration-300 flex items-center justify-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              Add to Cart
            </button>
          </div>
        </div>
      );

    case "minimal":
      return (
        <Link href={`/products/${product.slug}`}>
          <div className="group bg-gradient-to-br from-gray-50 to-white rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-transparent">
            {/* Product Image with Gradient Background */}
            <div className="relative w-full aspect-square overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 opacity-50"></div>

              {image ? (
                <Image
                  src={image}
                  alt={product.title}
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-700 relative z-10"
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center relative z-10">
                  <span className="text-gray-300 text-sm">No Image</span>
                </div>
              )}

              {/* Floating Discount Badge */}
              {discount > 0 && (
                <div className="absolute top-4 left-4 z-20">
                  <div className="relative">
                    <div className="absolute inset-0 bg-red-500 blur-md opacity-50"></div>
                    <div className="relative bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold px-3 py-2 rounded-lg">
                      SAVE {discount}%
                    </div>
                  </div>
                </div>
              )}

              {/* Hover Action Icons */}
              <div className="absolute bottom-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg hover:bg-primary hover:text-white transition-colors cursor-pointer">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Product Info - Clean Minimal */}
            <div className="p-6">
              <h3 className="text-base font-semibold text-gray-900 mb-3 line-clamp-2 min-h-[3rem] group-hover:text-primary transition-colors">
                {product.title}
              </h3>

              {/* Price with Animation */}
              <div className="flex items-center justify-between">
                {product.special_price ? (
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                      {formatCurrency(product.special_price)}
                    </span>
                    <span className="text-sm text-gray-400 line-through">
                      {formatCurrency(product.regular_price)}
                    </span>
                  </div>
                ) : (
                  <span className="text-2xl font-bold text-gray-900">
                    {formatCurrency(product.regular_price)}
                  </span>
                )}

                {/* Mini Cart Icon */}
                <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all duration-300">
                  <ShoppingCart className="w-4 h-4" />
                </div>
              </div>

              {/* Savings Info */}
              {product.special_price && (
                <div className="mt-3 inline-block">
                  <div className="bg-green-50 text-green-700 text-xs font-medium px-3 py-1 rounded-full">
                    You save{" "}
                    {formatCurrency(
                      product.regular_price - product.special_price
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </Link>
      );

    default:
      // Default fallback - Clean minimal design
      return (
        <Link href={`/products/${product.slug}`}>
          <div className="group bg-white rounded-lg overflow-hidden border border-gray-100 hover:shadow-lg transition-shadow duration-300">
            {/* Product Image */}
            <div className="relative w-full aspect-square overflow-hidden bg-gray-50">
              {image ? (
                <Image
                  src={image}
                  alt={product.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-gray-300">No Image</span>
                </div>
              )}

              {/* Discount Badge */}
              {discount > 0 && (
                <div className="absolute top-2 right-2 bg-red-500 text-white text-xs font-semibold px-2 py-1 rounded">
                  -{discount}%
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="p-4">
              <h3 className="text-sm font-medium text-gray-800 mb-2 line-clamp-2 h-10">
                {product.title}
              </h3>

              {/* Price */}
              <div className="flex items-center gap-2">
                {product.special_price ? (
                  <>
                    <span className="text-lg font-bold text-red-600">
                      {formatCurrency(product.special_price)}
                    </span>
                    <span className="text-sm text-gray-400 line-through">
                      {formatCurrency(product.regular_price)}
                    </span>
                  </>
                ) : (
                  <span className="text-lg font-bold text-gray-900">
                    {formatCurrency(product.regular_price)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </Link>
      );
  }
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
    <div className="w-full bg-white py-8">
      <div className="w-full md:mx-auto md:px-0 px-4 sm:px-6 md:w-4/5">
        {/* Section Title */}
        {/* <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            Featured Products
          </h2>
          <p className="text-gray-600 mt-1">Check out our handpicked items</p>
        </div> */}
        <SectionHeader
          title="Featured Products"
          subtitle="Check out our handpicked items"
          variant="centered"
          alignment="center"
        />

        {/* Products Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {product1 && (
            <FeaturedProductCard
              productPromise={Promise.resolve(product1)}
              variant="overlay"
            />
            // overlay
          )}
          {product2 && (
            <FeaturedProductCard
              productPromise={Promise.resolve(product2)}
              variant="overlay"
            />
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
      <div className="w-full bg-gray-100">
        <div className=" mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="relative w-full h-[250px] sm:h-[350px] md:h-[450px] lg:h-[calc(100vh-10rem)] xl:h-[calc(100vh-12rem)]] rounded-lg overflow-hidden">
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

      {/* Featured Products Section */}
      {hasValidProducts && (
        <Suspense
          fallback={
            <div className="w-full bg-white py-8">
              <div className="max-w-7xl md:w-4/5 mx-auto px-4 sm:px-6 ">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
