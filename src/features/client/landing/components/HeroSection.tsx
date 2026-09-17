import Link from "next/link";
import { formatCurrency } from "@/utils/formatCurrency";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";
import { getActiveHeroSection } from "../lib/heroSection-server";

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
      is_campaigned_product: raw.is_campaigned_product,
    };
    return product;
  } catch (e) {
    console.error("Failed to fetch product (server):", e);
    return null;
  }
}

function FeaturedProductCard({ product }: { product: Product }) {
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

function FeaturedProductsSection({ products }: { products: Product[] }) {
  // Only show section if at least one product exists
  if (!products.length) {
    return null;
  }

  return (
    <div className="">
      <div className="text-center lg:text-left">
        <h2 className="text-xl text-center bg-amber-50/60 font-semibold text-foreground mb-1">
          🛒 Discover our top picks
        </h2>
      </div>
      {products.map((product) => (
        <FeaturedProductCard key={product._id} product={product} />
      ))}
    </div>
  );
}

export async function HeroSection() {
  const heroSection = await getActiveHeroSection();

  // Render a visible placeholder rather than nothing at all: returning
  // undefined here made a missing/unreachable banner indistinguishable from a
  // working page, which is how a 403 on the old admin endpoint went unnoticed.
  if (!heroSection) {
    return (
      <section>
        <div className="w-full mx-auto px-4 py-6 md:pb-16 md:px-0">
          <div className="rounded-md border border-slate-300 bg-card px-6 py-16 text-center shadow-none">
            <h2 className="text-2xl font-semibold text-foreground mb-2">
              Welcome to Our Store
            </h2>
            <p className="text-muted-foreground">
              Discover amazing products across our collection.
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Check if products actually exist by fetching them
  const featuredIds = [
    heroSection.feature_product_1,
    heroSection.feature_product_2,
    heroSection.feature_product_3,
  ].filter((id): id is string => Boolean(id));

  const products = (
    await Promise.all(featuredIds.map((id) => getProduct(id)))
  ).filter((product): product is Product => product !== null);

  const hasValidProducts = products.length > 0;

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
                src={getFullUrl(heroSection.banner_image) || "/placeholder.svg"}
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
          {hasValidProducts && <FeaturedProductsSection products={products} />}
        </div>
      </div>
    </section>
  );
}
