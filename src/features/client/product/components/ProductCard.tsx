"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star, ShoppingCart } from "lucide-react";
import Image from "next/image";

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

interface ProductCardProps {
  product: Product;
  index: number;
}

export function ProductCard({ product, index }: ProductCardProps) {
  // console.log("Rendering ProductCard for:", product);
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

  return (
    <motion.div
      key={product._id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
    >
      <Card className="group hover:shadow-lg transition-all duration-300 overflow-hidden py-0 bg-[url('/bg1.jpg')] bg-cover border border-gray-200 hover:border-teal-200">
        <div className="bg-gradient-to-b from-white via-white/70 to-white/85 hover:via-white/70 hover:from-white/90 hover:to-white/90 transition-colors">
          <CardContent className="p-4">
            {/* Product Image */}
            <div className="relative aspect-square mb-4 overflow-hidden rounded-lg bg-gray-100">
              <Link href={`/products/${product.slug}`}>
                <Image
                  src={product.images?.[0] || "/placeholder.svg"}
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
            <div className="space-y-2">
              <Link href={`/products/${product.slug}`}>
                <h3
                  className="font-medium text-sm text-gray-900 hover:text-primary transition-colors overflow-hidden"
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
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-primary">
                    {formatPrice(
                      product.special_price || product.regular_price
                    )}
                  </span>
                  {product.special_price &&
                    product.special_price < product.regular_price && (
                      <span className="text-sm text-gray-500 line-through">
                        {formatPrice(product.regular_price)}
                      </span>
                    )}
                </div>

                {/* Buy Now Button */}
                <Link href={`/products/${product.slug}`}>
                  <Button
                    size="sm"
                    className="text-xs px-3 py-1 h-7 bg-primary hover:bg-primary/90 transition-colors"
                  >
                    <ShoppingCart className="w-3 h-3 mr-1" />
                    Buy Now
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
