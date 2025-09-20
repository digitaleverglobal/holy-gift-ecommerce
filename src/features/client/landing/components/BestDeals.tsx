import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";
import { ProductCard } from "@/features/client/product/components/ProductCard";

// Types for API data
interface Product {
  _id: string;
  title: string;
  slug: string;
  images: string[];
  regular_price: number;
  special_price?: number;
  category_id:
    | {
        _id: string;
        title: string;
        slug: string;
      }
    | string;
  status: "active" | "inactive";
  created_at: string;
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

  return (
    <section className="container mx-auto px-4 py-12">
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
        {products.map((highlightProduct, index) => (
          <ProductCard
            key={highlightProduct._id}
            product={highlightProduct.product}
            index={index}
          />
        ))}
      </div>
    </section>
  );
}
