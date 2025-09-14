"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star, Package } from "lucide-react";
import Image from "next/image";

export function ProductCard({
  product,
  index,
}: {
  product: any;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: index * 0.15,
        ease: "easeOut",
      }}
      viewport={{ once: true }}
      whileHover={{ y: -6 }}
      className="w-full"
    >
      <Card className="group py-0 overflow-hidden border bg-white shadow-none hover:shadow-md transition-shadow duration-300 rounded-lg">
        <CardContent className="p-0">
          {/* Image Section */}
          <div className="relative h-60 bg-gray-100 rounded-t-lg overflow-hidden">
            <Link href={`/products/${product.id}`}>
              <Image
                src={product.images[0] || "/placeholder.svg"}
                alt={product.name}
                width={400}
                height={400}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = "none";
                  target.nextElementSibling?.classList.remove("hidden");
                }}
              />
            </Link>
            {/* Fallback for no image */}
            <div
              className={`w-full h-full flex items-center justify-center ${
                product.images[0] ? "hidden" : ""
              }`}
            >
              <div className="text-center text-gray-400">
                <Package className="h-10 w-10 mx-auto mb-1 opacity-60" />
                <span className="text-xs font-light tracking-wide">
                  NO IMAGE
                </span>
              </div>
            </div>
            {/* Featured Tag */}
            <div className="absolute top-3 left-3 bg-emerald-500 text-white text-xs font-medium tracking-tight px-2 py-1 rounded">
              Featured
            </div>
          </div>

          {/* Product Info */}
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < Math.floor(product.rating)
                        ? "text-amber-400 fill-current"
                        : "text-gray-200"
                    }`}
                  />
                ))}
                <span className="text-xs text-gray-400 ml-1">
                  ({product.reviewCount})
                </span>
              </div>
            </div>

            <Link href={`/products/${product.id}`}>
              <h3 className="text-base font-medium text-gray-900 group-hover:text-gray-700 transition-colors line-clamp-1 tracking-tight">
                {product.name}
              </h3>
            </Link>

            <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed font-light">
              {product.description}
            </p>

            <div className="flex items-center justify-between">
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-semibold text-gray-900">
                  ৳{product.basePrice}
                </span>
                {product.variants.length > 1 && (
                  <span className="text-xs text-gray-400 font-light">
                    +{product.variants.length - 1} variants
                  </span>
                )}
              </div>
              <Button
                asChild
                size="sm"
                variant="ghost"
                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md px-3 py-1 transition-colors"
              >
                <Link href={`/products/${product.id}`}>View</Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
