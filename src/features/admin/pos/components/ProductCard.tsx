"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Package } from "lucide-react";
import { ProductVariant } from "../types/pos.types";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ProductCardProps {
  variant: ProductVariant;
  onAddToCart: (variant: ProductVariant) => void;
  disabled?: boolean;
}

export function ProductCard({
  variant,
  onAddToCart,
  disabled,
}: ProductCardProps) {
  const hasStock = Number(variant.stock) > 0;
  const hasSpecialPrice = variant.special_price < variant.regular_price;
  const displayPrice = variant.special_price || variant.regular_price;
  const stockCount = Number(variant.stock);
  console.log(variant, "variant in product card");
  return (
    <Card className="group hover:shadow-md transition-all duration-200 border border-gray-200 hover:border-teal-200 p-0">
      <CardContent className="p-4">
        {/* Image Section */}
        <div className="aspect-square bg-gray-100 rounded-lg mb-3 relative overflow-hidden">
          {variant.product_id &&
          Array.isArray(variant.product_id.images) &&
          variant.product_id.images.length > 0 ? (
            // variant.variant_wise_image.length > 0 ? (
            <Image
              // src={variant.variant_wise_image[0]}
              src={
                getFullUrl(variant.product_id.images[0]) ?? "/placeholder.svg"
              }
              alt={variant.product_id.title}
              height={200}
              width={200}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
                target.nextElementSibling?.classList.remove("hidden");
              }}
            />
          ) : null}

          {/* Fallback for no image */}
          <div
            className={`w-full h-full flex items-center justify-center ${
              variant.image_url?.length > 0 ? "hidden" : ""
            }`}
          >
            <div className="text-center text-gray-400">
              <Package className="h-12 w-12 mx-auto mb-2" />
              <span className="text-sm">NO IMAGE AVAILABLE</span>
            </div>
          </div>

          {/* Stock Badge */}
          <div className="absolute top-2 right-2">
            <Badge
              variant={hasStock ? "default" : "destructive"}
              className={`text-xs ${hasStock && "bg-emerald-500 text-white"}`}
            >
              Stock: {stockCount}
            </Badge>
          </div>
        </div>

        {/* Product Info */}
        <div className="space-y-1">
          <h3 className="font-semibold text-sm line-clamp-2 text-gray-900 ">
            {variant.product_id.title}
          </h3>

          {/* Price Section */}
          <div className="space-y-1">
            {hasSpecialPrice ? (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-600">
                  ৳ {variant.special_price}
                </span>
                <span className="text-sm text-gray-500 line-through">
                  ৳ {variant.regular_price}
                </span>
              </div>
            ) : (
              <span className="font-semibold text-gray-900">
                ৳{displayPrice}
              </span>
            )}
          </div>

          {/* SKU */}
          <p className="text-xs text-gray-500">
            Variant: {variant.variant_type ? variant.variant_type : "Base"}
          </p>
        </div>

        {/* Add Button */}
        <Button
          onClick={() => onAddToCart(variant)}
          // disabled={!hasStock || disabled}
          className="w-full mt-3  text-white transition-colors "
          size="sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Item
        </Button>
      </CardContent>
    </Card>
  );
}
