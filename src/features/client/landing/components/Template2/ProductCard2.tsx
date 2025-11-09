"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShoppingCart, Loader2, Heart } from "lucide-react";
import Image from "next/image";

interface Product {
  _id: string;
  title: string;
  slug: string;
  regular_price: number;
  special_price?: number;
  is_campaigned_product: boolean;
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

interface ProductCardProps {
  product: Product;
  index: number;
  viewMode?: "grid" | "list";
}

export function ProductCard2({
  product,
  index,
  viewMode = "grid",
}: ProductCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  console.log(product);
  useEffect(() => {
    if (isLoading) {
      const timer = setTimeout(() => setIsLoading(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [isLoading]);

  const formatPrice = (price: number) => {
    return `৳${price.toLocaleString()}`;
  };

  const getDiscountPercentage = (regular: number, special?: number) => {
    if (!special || special >= regular) return 0;
    return Math.round(((regular - special) / regular) * 100);
  };

  const discount = getDiscountPercentage(
    product.regular_price,
    product.special_price
  );

  if (viewMode === "list") {
    return (
      <motion.div
        key={product._id}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, delay: index * 0.05 }}
      >
        <Card className="group py-0 hover:shadow-md transition-all duration-300 overflow-hidden border border-gray-600 bg-gray-800/80 backdrop-blur-sm">
          <CardContent className="p-0">
            <div className="flex gap-4">
              {/* Image Container */}
              <div className="relative w-32 h-32 flex-shrink-0 overflow-hidden">
                <Link
                  href={`${
                    product.is_campaigned_product
                      ? `/product/${product.slug}`
                      : `/products/${product.slug}`
                  }`}
                >
                  <Image
                    src={product.images?.[0] || "/placeholder.svg"}
                    alt={product.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    width={128}
                    height={128}
                  />
                </Link>

                {discount > 0 && (
                  <div className="absolute top-2 left-2 bg-red-500 text-white text-xs font-semibold px-2 py-1 rounded">
                    -{discount}%
                  </div>
                )}

                <button
                  onClick={() => setIsFavorite(!isFavorite)}
                  className="absolute top-2 right-2 w-7 h-7 bg-gray-800/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-gray-700 transition-colors"
                >
                  <Heart
                    className={`w-4 h-4 transition-colors ${
                      isFavorite ? "fill-red-500 text-red-500" : "text-gray-300"
                    }`}
                  />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 py-3 pr-4 flex flex-col justify-between min-w-0">
                <div>
                  {typeof product.category_id === "object" &&
                    product.category_id && (
                      <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide">
                        {product.category_id.title}
                      </p>
                    )}

                  <Link href={`/products/${product.slug}`}>
                    <h3 className="font-medium text-base text-white hover:text-amber-400 transition-colors line-clamp-2 mb-2">
                      {product.title}
                    </h3>
                  </Link>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-lg text-white">
                      {formatPrice(
                        product.special_price || product.regular_price
                      )}
                    </span>
                    {product.special_price &&
                      product.special_price < product.regular_price && (
                        <span className="text-sm text-gray-400 line-through">
                          {formatPrice(product.regular_price)}
                        </span>
                      )}
                  </div>

                  <Link
                    href={`${
                      product.is_campaigned_product
                        ? `/product/${product.slug}`
                        : `/products/${product.slug}`
                    }`}
                  >
                    <Button
                      size="sm"
                      className="bg-amber-600 hover:bg-amber-700 text-white px-4 h-9"
                      onClick={() => setIsLoading(true)}
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Buy Now"
                      )}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  // Grid view (default) - Minimalist Design
  return (
    <motion.div
      key={product._id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="h-full"
    >
      <Card className="group py-0 hover:shadow-lg transition-all duration-300 overflow-hidden border border-gray-600 bg-gray-800 h-full flex flex-col">
        <CardContent className="p-0 flex flex-col h-full">
          {/* Image Container - Fixed aspect ratio */}
          <div className="relative aspect-square overflow-hidden bg-gray-700">
            <Link href={`/products/${product.slug}`}>
              <Image
                src={product.images?.[0] || "/placeholder.svg"}
                alt={product.title}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                width={400}
                height={400}
              />
            </Link>

            {/* Discount Badge */}
            {discount > 0 && (
              <div className="absolute top-3 left-3 bg-red-500 text-white text-xs font-semibold px-2.5 py-1 rounded-sm">
                -{discount}%
              </div>
            )}
          </div>

          {/* Product Info - Fixed height */}
          <div className="p-4 flex flex-col flex-1">
            {/* Category */}
            {/* {typeof product.category_id === "object" && product.category_id && (
              <p className="text-xs text-gray-400 mb-1.5 uppercase tracking-wide">
                {product.category_id.title}
              </p>
            )} */}

            {/* Title - Always 2 lines with truncation */}
            <Link
              href={`${
                product.is_campaigned_product
                  ? `/product/${product.slug}`
                  : `/products/${product.slug}`
              }`}
            >
              <h3
                className="font-medium text-sm text-white hover:text-amber-400 transition-colors mb-3 line-clamp-2"
                style={{ minHeight: "2.5rem" }}
              >
                {product.title}
              </h3>
            </Link>

            {/* Spacer to push button to bottom */}
            <div className="flex-1" />

            {/* Price */}
            <div className="flex items-baseline gap-2 mb-3">
              <span className="font-bold text-lg text-white">
                {formatPrice(product.special_price || product.regular_price)}
              </span>
              {product.special_price &&
                product.special_price < product.regular_price && (
                  <span className="text-sm text-gray-400 line-through">
                    {formatPrice(product.regular_price)}
                  </span>
                )}
            </div>

            {/* Buy Now Button - Full width */}
            <Link
              href={`${
                product.is_campaigned_product
                  ? `/product/${product.slug}`
                  : `/products/${product.slug}`
              }`}
              className="block"
            >
              <Button
                className="w-full bg-gradient-to-tr from-amber-600 to-amber-400 hover:from-amber-700 hover:to-amber-600 text-white h-10 font-medium transition-colors"
                onClick={() => setIsLoading(true)}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Buy Now
                  </>
                )}
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
