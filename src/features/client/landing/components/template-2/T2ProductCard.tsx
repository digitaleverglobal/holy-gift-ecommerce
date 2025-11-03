"use client";

import Link from "next/link";
import Image from "next/image";
import { formatCurrency } from "@/utils/formatCurrency";
interface Product {
  _id: string;
  title: string;
  slug: string;
  regular_price: number;
  special_price?: number;
  images: string[];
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

type ProductCardVariant = "overlay";

interface ProductCardProps {
  product: Product;
  index?: number;
  variant?: ProductCardVariant;
  showQuickView?: boolean;
  showWishlist?: boolean;
  showAddToCart?: boolean;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

const getDiscountPercentage = (regular: number, special?: number) => {
  if (!special || special >= regular) return 0;
  return Math.round(((regular - special) / regular) * 100);
};

// ============================================
// PRODUCT CARD COMPONENT
// ============================================

export function T2ProductCard({
  product,
  variant = "overlay",
}: ProductCardProps) {
  const image = product.images?.[0];
  const discount = getDiscountPercentage(
    product.regular_price,
    product.special_price
  );

  switch (variant) {
    case "overlay":
    default:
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
  }
}
