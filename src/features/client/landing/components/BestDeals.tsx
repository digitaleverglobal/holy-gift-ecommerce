import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";

// Types for API data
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

interface BestDealsData {
  _id: string;
  title: string;
  title_color: string;
  display_order: number;
  max_products: number;
  products: HighlightProduct[];
}
function formatPrice(price: number) {
  return `৳${price.toLocaleString()}`;
}

function getDiscountPercentage(regular: number, special?: number) {
  if (!special || special >= regular) return 0;
  return Math.round(((regular - special) / regular) * 100);
}

function getProductImage(images: string[]) {
  return images && images.length > 0 ? images[0] : "/placeholder.jpg";
}

async function fetchBestDealsData(): Promise<BestDealsData | null> {
  noStore();
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL || ""}/api/highlight-products`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.status) return null;
    const bestDeals = (json.data as BestDealsData[]).find((item) =>
      item.title.toLowerCase().includes("best deal")
    );
    return bestDeals || null;
  } catch (e) {
    console.error("Failed to fetch best deals (server):", e);
    return null;
  }
}

export async function BestDeals() {
  const data = await fetchBestDealsData();

  if (!data || !data.products || data.products.length === 0) {
    return (
      <section className="bg-gradient-to-br from-red-50 via-pink-50 to-orange-50 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h2 className="text-3xl font-bold mb-4 text-gray-900">
              Best Deals
            </h2>
            <p className="text-gray-600">No deals available at the moment.</p>
          </div>
        </div>
      </section>
    );
  }

  const products = [...data.products].sort(
    (a, b) => a.display_order - b.display_order
  );

  // Fixed countdown reference (could be computed from some future timestamp if provided)
  const dealEndsIn = { days: 16, hours: 21, minutes: 57, seconds: 23 };

  return (
    <section className="bg-gradient-to-br from-red-50 via-pink-50 to-orange-50 py-16">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 mb-6">
            <h2 className="text-4xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
              {data.title}
            </h2>
          </div>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Don't miss out on these incredible deals! Limited time offers on our
            best products.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((highlightProduct, index) => {
            const product = highlightProduct.product;
            const discountPercentage = getDiscountPercentage(
              product.regular_price,
              product.special_price
            );
            const isOnSale =
              product.special_price &&
              product.special_price < product.regular_price;
            return (
              <div
                key={highlightProduct._id}
                className="group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2"
              >
                <div className="relative overflow-hidden">
                  <img
                    src={getProductImage(product.images)}
                    alt={product.title}
                    className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  {discountPercentage > 0 && (
                    <div className="absolute top-4 left-4 bg-gradient-to-r from-red-500 to-pink-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg">
                      {discountPercentage}% OFF
                    </div>
                  )}
                  {index < 3 && (
                    <div className="absolute top-4 right-4 bg-gradient-to-r from-orange-400 to-red-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg animate-pulse">
                      🔥 HOT
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <Link href={`/products/${product.slug}`}>
                    <h3 className="font-bold text-gray-900 mb-3 text-lg line-clamp-2 hover:text-red-600 transition-colors">
                      {product.title}
                    </h3>
                  </Link>
                  <div className="mb-4">
                    {isOnSale ? (
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-400 line-through text-sm">
                          {formatPrice(product.regular_price)}
                        </span>
                        <span className="text-red-600 font-bold text-xl">
                          {formatPrice(product.special_price!)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-red-600 font-bold text-xl">
                        {formatPrice(product.regular_price)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
