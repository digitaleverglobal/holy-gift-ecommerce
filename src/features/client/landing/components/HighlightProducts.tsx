"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";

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

interface HighlightProductType {
  _id: string;
  title: string;
  title_color: string;
  display_order: number;
  max_products: number;
  products: HighlightProduct[];
}

/**
 * HighlightProducts Component
 *
 * Displays product categories in a grid layout with:
 * - Dynamic categories from admin panel
 * - Each category shows products added by admin
 * - Responsive design with product cards
 */
export function HighlightProducts() {
  const [highlightTypes, setHighlightTypes] = useState<HighlightProductType[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchHighlightProducts();
  }, []);

  const fetchHighlightProducts = async () => {
    try {
      const response = await fetch("/api/highlight-products");
      const result = await response.json();

      if (result.status) {
        // Filter out "Best Deals" titles (case insensitive)
        const filteredData = (result.data || []).filter(
          (highlightType: HighlightProductType) => {
            const title = highlightType.title.toLowerCase();
            return !title.includes("best deal");
          }
        );
        setHighlightTypes(filteredData);
      } else {
        setError(result.message || "Failed to load highlight products");
      }
    } catch (error) {
      console.error("Error fetching highlight products:", error);
      setError("Failed to load highlight products");
    } finally {
      setLoading(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm"
              >
                <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                  <div className="h-4 bg-gray-300 rounded animate-pulse"></div>
                </div>
                <div className="p-4 space-y-3">
                  {Array.from({ length: 3 }).map((_, productIndex) => (
                    <div
                      key={productIndex}
                      className="flex items-center space-x-3"
                    >
                      <div className="w-12 h-12 bg-gray-300 rounded animate-pulse"></div>
                      <div className="flex-1">
                        <div className="h-3 bg-gray-300 rounded animate-pulse mb-2"></div>
                        <div className="h-4 bg-gray-300 rounded animate-pulse w-16"></div>
                      </div>
                    </div>
                  ))}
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
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="text-center text-red-600">
            <p>{error}</p>
          </div>
        </div>
      </section>
    );
  }

  // Empty state
  if (highlightTypes.length === 0) {
    return (
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="text-center text-gray-500">
            <p>No highlight products configured.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12">
      <div className="container mx-auto px-4">
        {/* Grid Layout for Categories */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {highlightTypes.map((highlightType) => (
            <div
              key={highlightType._id}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm"
            >
              {/* Category Header */}
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <h3
                  className={`font-bold text-sm ${highlightType.title_color} tracking-wide`}
                >
                  {highlightType.title}
                </h3>
              </div>

              {/* Products List */}
              <div className="p-4 space-y-3">
                {highlightType.products
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((highlightProduct, productIndex) => (
                    <ProductCard
                      key={highlightProduct._id}
                      product={highlightProduct.product}
                      isFirst={productIndex === 0}
                    />
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * ProductCard Component
 * Individual product card within each category
 */
interface ProductCardProps {
  product: Product;
  isFirst: boolean;
}

function ProductCard({ product, isFirst }: ProductCardProps) {
  const formatPrice = (price: number) => {
    return `৳${price.toLocaleString()}`;
  };

  const getDisplayPrice = () => {
    if (
      product.special_price &&
      product.special_price < product.regular_price
    ) {
      return formatPrice(product.special_price);
    }
    return formatPrice(product.regular_price);
  };

  const getProductImage = () => {
    if (product.images && product.images.length > 0) {
      return product.images[0];
    }
    return "/placeholder.jpg"; // Default placeholder image
  };

  return (
    <Link href={`/products/${product.slug}`} className="block group">
      <div className="flex items-center space-x-3 hover:bg-gray-50 rounded-md p-2 transition-colors duration-200">
        {/* Product Image */}
        <div className="flex-shrink-0">
          <img
            src={getProductImage()}
            alt={product.title}
            className="w-12 h-12 object-cover rounded border border-gray-200"
            onError={(e) => {
              // Fallback to placeholder if image fails to load
              e.currentTarget.src = "/placeholder.jpg";
            }}
          />
        </div>

        {/* Product Details */}
        <div className="flex-1 min-w-0">
          {/* Product Name */}
          <h4 className="text-xs font-medium text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors leading-tight">
            {product.title}
          </h4>

          {/* Product Price */}
          <div className="mt-1">
            <span className="text-sm font-bold text-blue-600">
              {getDisplayPrice()}
            </span>
            {product.special_price &&
              product.special_price < product.regular_price && (
                <span className="text-xs text-gray-400 line-through ml-2">
                  {formatPrice(product.regular_price)}
                </span>
              )}
          </div>
        </div>
      </div>
    </Link>
  );
}

export default HighlightProducts;
