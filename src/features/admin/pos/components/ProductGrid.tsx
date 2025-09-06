"use client";

import React from "react";
import { ProductCard } from "./ProductCard";
import { ProductVariant } from "../types/pos.types";

interface ProductGridProps {
  variants: ProductVariant[];
  onAddToCart: (variant: ProductVariant) => void;
  loading?: boolean;
}

export function ProductGrid({
  variants,
  onAddToCart,
  loading,
}: ProductGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="bg-gray-200 animate-pulse rounded-lg h-80"
          />
        ))}
      </div>
    );
  }

  if (!variants || variants.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-gray-500">
        <div className="text-6xl mb-4">📦</div>
        <h3 className="text-lg font-medium mb-2">No products found</h3>
        <p className="text-sm">Try adjusting your search criteria</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-4">
      {variants.map((variant) => (
        <ProductCard
          key={variant._id}
          variant={variant}
          onAddToCart={onAddToCart}
        />
      ))}
    </div>
  );
}
