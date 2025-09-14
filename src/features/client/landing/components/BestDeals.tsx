"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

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

export function BestDeals() {
  const [timeLeft, setTimeLeft] = useState({
    days: 16,
    hours: 21,
    minutes: 57,
    seconds: 23,
  });
  const [isClient, setIsClient] = useState(false);
  const [bestDealsData, setBestDealsData] = useState<BestDealsData | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsClient(true);
    fetchBestDeals();

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        } else if (prev.days > 0) {
          return {
            ...prev,
            days: prev.days - 1,
            hours: 23,
            minutes: 59,
            seconds: 59,
          };
        }
        return prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const fetchBestDeals = async () => {
    try {
      const response = await fetch("/api/highlight-products");
      const result = await response.json();

      if (result.status) {
        // Find "Best Deals" category (case insensitive)
        const bestDeals = result.data.find((item: BestDealsData) =>
          item.title.toLowerCase().includes("best deal")
        );
        setBestDealsData(bestDeals || null);
      } else {
        setError(result.message || "Failed to load best deals");
      }
    } catch (error) {
      console.error("Error fetching best deals:", error);
      setError("Failed to load best deals");
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return `৳${price.toLocaleString()}`;
  };

  const getDiscountPercentage = (regular: number, special?: number) => {
    if (!special || special >= regular) return 0;
    return Math.round(((regular - special) / regular) * 100);
  };

  const getProductImage = (images: string[]) => {
    return images && images.length > 0 ? images[0] : "/placeholder.jpg";
  };

  // Loading state
  if (loading) {
    return (
      <section className="bg-gradient-to-br from-red-50 via-pink-50 to-orange-50 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <div className="h-8 bg-gray-300 rounded w-48 mx-auto mb-4 animate-pulse"></div>
            <div className="h-6 bg-gray-300 rounded w-96 mx-auto animate-pulse"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="bg-white rounded-2xl shadow-lg overflow-hidden"
              >
                <div className="h-48 bg-gray-300 animate-pulse"></div>
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-gray-300 rounded animate-pulse"></div>
                  <div className="h-6 bg-gray-300 rounded w-24 animate-pulse"></div>
                  <div className="h-10 bg-gray-300 rounded animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Error state
  if (error) {
    return (
      <section className="bg-gradient-to-br from-red-50 via-pink-50 to-orange-50 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center text-red-600">
            <h2 className="text-3xl font-bold mb-4">Best Deals</h2>
            <p>{error}</p>
          </div>
        </div>
      </section>
    );
  }

  // No deals available
  if (
    !bestDealsData ||
    !bestDealsData.products ||
    bestDealsData.products.length === 0
  ) {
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

  const products = bestDealsData.products.sort(
    (a, b) => a.display_order - b.display_order
  );

  return (
    <section className="bg-gradient-to-br from-red-50 via-pink-50 to-orange-50 py-16">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 mb-6">
            <h2 className="text-4xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
              {bestDealsData.title}
            </h2>
            <div className="flex items-center space-x-3 bg-white rounded-full px-6 py-3 shadow-lg">
              <span className="text-gray-700 font-medium">Deals end in</span>
              <div className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-4 py-2 rounded-full font-bold text-sm">
                {isClient ? (
                  <>
                    {timeLeft.days}d : {timeLeft.hours}h : {timeLeft.minutes}m :{" "}
                    {timeLeft.seconds}s
                  </>
                ) : (
                  "16d : 21h : 57m : 23s"
                )}
              </div>
            </div>
          </div>

          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Don't miss out on these incredible deals! Limited time offers on our
            best products.
          </p>
        </div>

        {/* Products Grid */}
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

                  {/* Discount Badge */}
                  {discountPercentage > 0 && (
                    <div className="absolute top-4 left-4 bg-gradient-to-r from-red-500 to-pink-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg">
                      {discountPercentage}% OFF
                    </div>
                  )}

                  {/* Hot Badge for first few items */}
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

                  {/* Pricing */}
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
