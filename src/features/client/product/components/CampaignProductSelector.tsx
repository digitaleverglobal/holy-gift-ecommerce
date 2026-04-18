"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ProductCampaignProduct,
  trackCampaignClick,
} from "@/lib/api/product-campaigns";
import { Package, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";
import { getVariantAttributes } from "@/features/admin/products/lib/api/productService";

interface CampaignProductSelectorProps {
  products: ProductCampaignProduct[];
  campaignId: string;
  currentProductSlug?: string; // The product being viewed
  onProductSelect: (product: ProductCampaignProduct) => void;
  selectedProduct?: ProductCampaignProduct | null;
  className?: string;
}

interface VariantAttributeData {
  _id: string;
  attribute_item_id: {
    _id: string;
    item_name: string;
  };
}

interface EnrichedVariant extends ProductCampaignProduct {
  attributeNames?: string;
}

export function CampaignProductSelector({
  products,
  campaignId,
  currentProductSlug,
  onProductSelect,
  selectedProduct,
  className = "",
}: CampaignProductSelectorProps) {
  // State to store enriched variants with attribute names
  const [enrichedVariants, setEnrichedVariants] = useState<EnrichedVariant[]>(
    [],
  );
  const [isLoadingAttributes, setIsLoadingAttributes] = useState(true);

  // Fetch variant attributes on mount
  useEffect(() => {
    const fetchVariantAttributes = async () => {
      setIsLoadingAttributes(true);
      try {
        const enriched = await Promise.all(
          products.map(async (variant) => {
            try {
              const response = await getVariantAttributes(variant.variant_id);
              const attributes = response.data.attributes || [];
              const attributeNames = attributes
                .map(
                  (attr: VariantAttributeData) =>
                    attr.attribute_item_id?.item_name || "",
                )
                .filter(Boolean)
                .join(" • ");

              return {
                ...variant,
                attributeNames: attributeNames || variant.sku,
              };
            } catch (error) {
              // If fetching attributes fails, fall back to SKU
              console.error(
                `Error fetching attributes for variant ${variant.variant_id}:`,
                error,
              );
              return {
                ...variant,
                attributeNames: variant.sku,
              };
            }
          }),
        );
        setEnrichedVariants(enriched);
      } catch (error) {
        console.error("Error enriching variants with attributes:", error);
        // Fallback to original products with SKU
        setEnrichedVariants(
          products.map((p) => ({ ...p, attributeNames: p.sku })),
        );
      } finally {
        setIsLoadingAttributes(false);
      }
    };

    if (products.length > 0) {
      fetchVariantAttributes();
    }
  }, [products]);

  // Auto-select the current product if it exists in the campaign

  // Group incoming products by parent product _id so variants are grouped together
  const groupedProductsMap = enrichedVariants.reduce(
    (acc: any, p) => {
      const pid = p.product?._id
        ? String(p.product._id)
        : p.product?.slug || p.variant_id;
      if (!acc[pid]) acc[pid] = { product: p.product, variants: [] };
      acc[pid].variants.push(p);
      return acc;
    },
    {} as Record<string, { product: any; variants: EnrichedVariant[] }>,
  );

  const groupedProducts = Object.values(groupedProductsMap);

  useEffect(() => {
    if (currentProductSlug && !selectedProduct && enrichedVariants.length > 0) {
      // find a variant that belongs to the current product slug and select it
      const currentVariant = enrichedVariants.find(
        (v) => v.product?.slug === currentProductSlug,
      );

      if (currentVariant) {
        onProductSelect(currentVariant as any);
      }
    }
  }, [currentProductSlug, enrichedVariants, selectedProduct, onProductSelect]);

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

  const effectivePrice = (product: ProductCampaignProduct) => {
    return product.variant_price.special || product.variant_price.regular;
  };

  // Show selector for any active campaign (even single product campaigns)
  if (products.length === 0) {
    return null;
  }

  // Show loading state while fetching attributes
  if (isLoadingAttributes) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="border-b border-gray-200 pb-3">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-indigo-600" />
            Loading Products...
          </h3>
        </div>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  // If only one product, show a simplified view
  const isMultiProduct = groupedProducts.length > 1;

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
            ? `${groupedProducts.length} products in this campaign`
            : "Special campaign pricing available"}
        </p>
      </div>

      {/* Product List - Adaptive layout */}
      <div className={`space-y-3`}>
        {groupedProducts.map((group: any, gIndex) => {
          const groupVariants = group.variants || [];
          // representative price: minimum of variant special/reg
          const groupMinPrice = Math.min(
            ...groupVariants.map(
              (v: any) => v.variant_price.special || v.variant_price.regular,
            ),
          );

          const groupSelected = groupVariants.some(
            (v: any) => v.variant_id === selectedProduct?.variant_id,
          );

          // Determine displayed price: if a variant in this group is selected, show its price; otherwise show group min
          const selectedVariantInGroup = groupVariants.find(
            (v: any) => v.variant_id === selectedProduct?.variant_id,
          );
          const displayedPrice = selectedVariantInGroup
            ? selectedVariantInGroup.variant_price.special ||
              selectedVariantInGroup.variant_price.regular
            : groupMinPrice;

          const hasSingleVariant = groupVariants.length === 1;
          const singleVariant = hasSingleVariant ? groupVariants[0] : null;

          return (
            <div
              key={group.product._id || gIndex}
              onClick={() => {
                // If only one variant, clicking the product selects it
                if (hasSingleVariant && singleVariant) {
                  handleProductSelect(singleVariant);
                }
              }}
              className={`border rounded-lg p-3 transition ${
                groupSelected
                  ? "border-emerald-500 bg-emerald-50 shadow-md"
                  : "bg-white border-gray-200"
              } ${
                hasSingleVariant
                  ? "cursor-pointer hover:border-gray-300 hover:shadow-sm"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  {hasSingleVariant && groupSelected && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                  )}
                  <div className="relative w-14 h-14 rounded-md overflow-hidden bg-gray-100 flex-shrink-0">
                    <Image
                      src={
                        getFullUrl(group.product.images?.[0] || "") ||
                        "/placeholder-image.png"
                      }
                      alt={group.product.title}
                      fill
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <h4 className="text-xs md:text-sm font-medium text-gray-900 flex items-center gap-2">
                      {group.product.title}
                    </h4>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm font-semibold text-gray-900">
                    ৳{displayedPrice}
                  </div>
                </div>
              </div>

              {/* Only show variant selector if there are multiple variants */}
              {groupVariants.length > 1 && (
                <div className="mt-3 flex flex-wrap gap-3 md:gap-5 items-center ">
                  {groupVariants.map(
                    (variant: EnrichedVariant, vIndex: number) => {
                      const isSelected =
                        selectedProduct?.variant_id === variant.variant_id;
                      // Use enriched attribute names instead of SKU array
                      const displayName = variant.attributeNames || variant.sku;

                      return (
                        <button
                          key={variant.variant_id}
                          onClick={() => handleProductSelect(variant)}
                          aria-pressed={isSelected}
                          className={`flex w-fit cursor-pointer items-center border gap-0 md:gap-3 px-3 py-2 rounded-md text-xs  md:text-sm text-left transition-all ${
                            isSelected
                              ? "bg-emerald-600 text-white  shadow-md  ring-0 ring-amber-300"
                              : "bg-white text-gray-800 border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isSelected ? (
                              <CheckCircle2 className="w-5 h-5 text-white flex-shrink-0" />
                            ) : (
                              <div className="w-5 h-5 rounded-sm bg-gray-100 flex-shrink-0" />
                            )}

                            <div className="min-w-0">
                              <div className="font-medium truncate">
                                {displayName}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    },
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Product Summary - More Compact */}
      {/* {selectedProduct && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className={`border rounded-lg p-3 
             bg-indigo-50 border-indigo-200
          `}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-2">
              <CheckCircle2
                className={`w-4 h-4 flex-shrink-0 ${
                  selectedProduct.stock === 0
                    ? "text-orange-600"
                    : "text-indigo-600"
                }`}
              />
              <div className="flex flex-col">
                <span
                  className={`text-xs md:text-sm font-medium ${
                    selectedProduct.stock === 0
                      ? "text-orange-900"
                      : "text-indigo-900"
                  }`}
                >
                  Selected: {selectedProduct.product.title}
                </span>
              </div>
            </div>
            <span
              className={`text-sm font-semibold ${
                selectedProduct.stock === 0
                  ? "text-orange-900"
                  : "text-indigo-900"
              }`}
            >
              ৳{effectivePrice(selectedProduct)}
            </span>
          </div>
        </motion.div>
      )} */}
    </div>
  );
}
