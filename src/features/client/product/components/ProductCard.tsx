"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star, ShoppingCart, Loader2 } from "lucide-react";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";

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

export function ProductCard({
  product,
  index,
  viewMode = "grid",
}: ProductCardProps) {
  // console.log("Rendering ProductCard for:", product);
  const [isLoading, setIsLoading] = useState(false);
  const [campaignSlug, setCampaignSlug] = useState<string | null>(null);

  // Fetch campaign slug if product is campaigned
  useEffect(() => {
    if (product.is_campaigned_product) {
      fetch(`/api/product-campaign-slug?productSlug=${product.slug}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.campaignSlug) {
            setCampaignSlug(data.campaignSlug);
          }
        })
        .catch((err) => console.error("Error fetching campaign slug:", err));
    }
  }, [product.is_campaigned_product, product.slug]);

  // Reset loading state after navigation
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

  const getBadgeForProduct = (product: Product, index: number) => {
    const discount = getDiscountPercentage(
      product.regular_price,
      product.special_price
    );
    const isNew =
      new Date(product.created_at) >
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    if (discount > 20)
      return { text: `${discount}% OFF`, variant: "secondary" as const };
    if (discount > 0)
      return { text: `${discount}% OFF`, variant: "destructive" as const };
    if (isNew && index < 2)
      return { text: "HOT", variant: "destructive" as const };
    if (index < 3) return { text: "BEST DEALS", variant: "default" as const };
    return null;
  };

  const badge = getBadgeForProduct(product, index);

  if (viewMode === "list") {
    return (
      <motion.div
        key={product._id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: index * 0.1 }}
      >
        <Card className="group hover:shadow-lg transition-all duration-300 overflow-hidden bg-[url('/bg1.jpg')] bg-cover border border-gray-200 hover:border-teal-200">
          <div className="bg-gradient-to-r from-white via-white/70 to-white/85 hover:via-white/70 hover:from-white/90 hover:to-white/90 transition-colors">
            <CardContent className="p-4">
              <div className="flex gap-4 sm:gap-6">
                {/* Product Image */}
                <div className="relative w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                  <Link
                    href={`${
                      product.is_campaigned_product
                        ? `/product/${product.slug}`
                        : `/products/${product.slug}`
                    }`}
                  >
                    <Image
                      src={getFullUrl(product.images?.[0])}
                      alt={product.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      width={200}
                      height={200}
                    />
                  </Link>

                  {/* Discount Badge */}
                  {badge && (
                    <Badge
                      variant={badge.variant}
                      className="absolute top-1 right-1 text-xs font-bold"
                    >
                      {badge.text}
                    </Badge>
                  )}
                </div>

                {/* Product Info */}
                <div className="flex-1 min-w-0 flex flex-col  justify-between">
                  <div>
                    <Link
                      href={`${
                        product.is_campaigned_product
                          ? `/product/${product.slug}`
                          : `/products/${product.slug}`
                      }`}
                    >
                      <h3 className="font-medium text-base sm:text-lg text-gray-900 hover:text-primary transition-colors mb-2 line-clamp-2">
                        {product.title}
                      </h3>
                    </Link>

                    {/* Category */}
                    {typeof product.category_id === "object" &&
                      product.category_id && (
                        <p className="text-sm text-gray-500 mb-2">
                          Category: {product.category_id.title}
                        </p>
                      )}
                  </div>

                  {/* Price and Buy Now Button */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2   ">
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-primary text-lg">
                        {formatPrice(
                          product.special_price || product.regular_price
                        )}
                      </span>
                      {product.special_price &&
                        product.special_price < product.regular_price && (
                          <span className="text-xs text-gray-500 line-through">
                            {formatPrice(product.regular_price)}
                          </span>
                        )}
                    </div>

                    <Link
                      href={`${
                        product.is_campaigned_product && campaignSlug
                          ? `/campaign/${campaignSlug}`
                          : `/products/${product.slug}`
                      }`}
                    >
                      <Button
                        size="sm"
                        className="text-sm px-3 py-2 h-9 bg-primary hover:bg-primary/90 transition-colors w-full sm:w-auto"
                        onClick={() => setIsLoading(true)}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <Loader2 className="w-4 h-4  animate-spin" />
                        ) : (
                          <ShoppingCart className="w-4 h-4 " />
                        )}
                        {isLoading ? "Loading..." : "Buy Now"}
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </CardContent>
          </div>
        </Card>
      </motion.div>
    );
  }

  // Grid view (default)
  return (
    <motion.div
      key={product._id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
    >
      <Card className="group hover:shadow-lg transition-all duration-300 overflow-hidden py-0 bg-[url('/bg1.jpg')] bg-cover border border-gray-200 hover:border-teal-200 h-full">
        <div className="bg-gradient-to-b from-white via-white/70 to-white/85 hover:via-white/70 hover:from-white/90 hover:to-white/90 transition-colors h-full">
          <CardContent className="p-4 h-full flex flex-col">
            {/* Product Image */}
            <div className="relative aspect-square mb-4 overflow-hidden rounded-lg bg-gray-100">
              <Link
                href={`${
                  product.is_campaigned_product && campaignSlug
                    ? `/campaign/${campaignSlug}`
                    : `/products/${product.slug}`
                }`}
              >
                <Image
                  src={getFullUrl(product.images?.[0])}
                  alt={product.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  width={500}
                  height={500}
                />
              </Link>

              {/* Discount Badge */}
              {badge && (
                <Badge
                  variant={badge.variant}
                  className="absolute top-2 right-2 text-xs font-bold"
                >
                  {badge.text}
                </Badge>
              )}
            </div>

            {/* Product Info */}
            <div className="flex flex-col flex-1">
              <Link
                href={`${
                  product.is_campaigned_product && campaignSlug
                    ? `/campaign/${campaignSlug}`
                    : `/products/${product.slug}`
                }`}
              >
                <h3
                  className="font-medium text-sm text-gray-900 hover:text-primary transition-colors overflow-hidden mb-2"
                  style={{
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    textOverflow: "ellipsis",
                  }}
                >
                  {product.title}
                </h3>
              </Link>

              {/* Price and Buy Now Button */}
              <div className="flex items-center justify-between mt-auto">
                <div className="flex items-center gap-1">
                  <span className="font-bold text-primary">
                    {formatPrice(
                      product.special_price || product.regular_price
                    )}
                  </span>
                  {product.special_price &&
                    product.special_price < product.regular_price && (
                      <span className="text-xs text-gray-500 line-through">
                        {formatPrice(product.regular_price)}
                      </span>
                    )}
                </div>

                {/* Buy Now Button */}
                <Link
                  href={`${
                    product.is_campaigned_product
                      ? `/product/${product.slug}`
                      : `/products/${product.slug}`
                  }`}
                >
                  <Button
                    size="sm"
                    className="text-xs px-2 py-1 h-7 bg-primary hover:bg-primary/90 transition-colors"
                    onClick={() => setIsLoading(true)}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                    ) : (
                      <ShoppingCart className="w-3 h-3 " />
                    )}
                    {isLoading ? "Loading..." : "Buy Now"}
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </div>
      </Card>
    </motion.div>
  );
}
