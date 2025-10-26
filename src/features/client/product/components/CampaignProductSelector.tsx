"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  ProductCampaignProduct,
  trackCampaignClick,
} from "@/lib/api/product-campaigns";
import { Package, CheckCircle2 } from "lucide-react";
import Image from "next/image";

interface CampaignProductSelectorProps {
  products: ProductCampaignProduct[];
  campaignId: string;
  currentProductSlug?: string; // The product being viewed
  onProductSelect: (product: ProductCampaignProduct) => void;
  selectedProduct?: ProductCampaignProduct | null;
  className?: string;
}

export function CampaignProductSelector({
  products,
  campaignId,
  currentProductSlug,
  onProductSelect,
  selectedProduct,
  className = "",
}: CampaignProductSelectorProps) {
  // Auto-select the current product if it exists in the campaign
  useEffect(() => {
    if (currentProductSlug && !selectedProduct) {
      const currentProduct = products.find(
        (p) => p.product.slug === currentProductSlug
      );
      if (currentProduct) {
        onProductSelect(currentProduct);
      }
    }
  }, [currentProductSlug, products, selectedProduct, onProductSelect]);

  const handleProductSelect = async (product: ProductCampaignProduct) => {
    try {
      // Track campaign click
      await trackCampaignClick(campaignId);
    } catch (error) {
      // Analytics failure shouldn't block user action
      console.warn("Failed to track campaign click:", error);
    }

    onProductSelect(product);
  };

  const getProductBadge = (product: ProductCampaignProduct) => {
    if (product.product.slug === currentProductSlug) {
      return { label: "Current", variant: "current" as const };
    }
    return null;
  };

  const getDiscountPercentage = (regular: number, special?: number) => {
    if (!special || special >= regular) return 0;
    return Math.round(((regular - special) / regular) * 100);
  };

  const effectivePrice = (product: ProductCampaignProduct) => {
    return product.variant_price.special || product.variant_price.regular;
  };

  // Show selector for any active campaign (even single product campaigns)
  if (products.length === 0) {
    return null;
  }

  // If only one product, show a simplified view
  const isMultiProduct = products.length > 1;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Section Header - Adaptive for single/multi product */}
      <div className="border-b border-gray-200 pb-3">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Package className="w-5 h-5 text-indigo-600" />
          {isMultiProduct ? "Choose Your Product" : "Campaign Product"}
        </h3>
        <p className="text-sm text-gray-600 mt-1">
          {isMultiProduct
            ? `${products.length} products in this campaign`
            : "Special campaign pricing available"}
        </p>
      </div>

      {/* Product List - Adaptive layout */}
      <div className={`space-y-3`}>
        {products.map((product, index) => {
          const badge = getProductBadge(product);
          const isSelected = selectedProduct?.variant_id === product.variant_id;
          const isOutOfStock = product.stock === 0;
          const discount = getDiscountPercentage(
            product.variant_price.regular,
            product.variant_price.special
          );

          return (
            <motion.div
              key={product.variant_id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className={`relative border h-full rounded-lg p-3 cursor-pointer transition-all duration-200 ${
                isSelected
                  ? "border-amber-500 bg-[#333333] text-white"
                  : "border-gray-200 hover:border-gray-300 bg-white"
              } ${isOutOfStock ? "opacity-60 cursor-not-allowed" : ""}`}
              onClick={() => !isOutOfStock && handleProductSelect(product)}
            >
              <div className="flex items-center gap-3">
                {/* Product Image - Small */}
                <div className="relative w-16 h-16 flex-shrink-0 rounded-md overflow-hidden bg-gray-100">
                  <Image
                    src={product.product.images?.[0] || "/placeholder.svg"}
                    alt={product.product.title}
                    fill
                    className="object-cover"
                  />

                  {/* Selection Indicator */}
                  {isSelected && (
                    <div className="absolute inset-0 bg-amber-500/20 flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6 text-amber-500" />
                    </div>
                  )}
                </div>

                {/* Product Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h4
                        className={`font-medium   truncate ${
                          isSelected ? "text-white" : "text-[#333333]"
                        }`}
                      >
                        {product.product.title}
                      </h4>
                      <p
                        className={`text-xs mt-1 ${
                          isSelected ? "text-gray-200" : "text-gray-500"
                        }`}
                      >
                        SKU: {product.sku}
                      </p>
                    </div>

                    {/* Price and Badges */}
                    <div className="text-right ml-3">
                      <div className="flex items-center gap-1 mb-1">
                        <span
                          className={`text-sm font-semibold ${
                            isSelected ? "text-white" : "text-gray-900"
                          }`}
                        >
                          ৳{effectivePrice(product)}
                        </span>
                        {product.variant_price.special && (
                          <span
                            className={`text-xs line-through ${
                              isSelected ? "text-gray-200" : "text-gray-500"
                            }`}
                          >
                            ৳{product.variant_price.regular}
                          </span>
                        )}
                      </div>

                      {/* Badges */}
                      <div className="flex items-center gap-1 justify-end">
                        {discount > 0 && (
                          <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                            {discount}% OFF
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Stock Status */}
                  {/* <div className="flex items-center justify-between mt-2">
                    <span
                      className={`text-xs font-medium ${
                        product.stock > 10
                          ? "text-green-600"
                          : product.stock > 0
                          ? "text-orange-600"
                          : "text-red-600"
                      }`}
                    >
                      {product.stock > 0
                        ? `${product.stock} in stock`
                        : "Out of stock"}
                    </span>

                    {isSelected && (
                      <span
                        className={`text-xs text-amber-500 font-medium flex items-center gap-1`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Selected
                      </span>
                    )}
                  </div> */}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Selected Product Summary - More Compact */}
      {selectedProduct && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-indigo-50 border border-indigo-200 rounded-lg p-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-medium text-indigo-900">
                Ready to order: {selectedProduct.product.title}
              </span>
            </div>
            <span className="text-sm font-semibold text-indigo-900">
              ৳{effectivePrice(selectedProduct)}
            </span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
