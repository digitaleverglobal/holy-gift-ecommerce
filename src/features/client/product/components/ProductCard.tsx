"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShoppingCart, Loader2 } from "lucide-react";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";
import { useCartStore } from "@/store/cart-store";
import { VariantSelectionDialog } from "@/features/client/cart/components/VariantSelectionDialog";
import { toast } from "sonner";
import { Product, ProductCardProps } from "../types/product";
import { FaMoneyBill } from "react-icons/fa6";

export function ProductCard({
  product,
  index,
  viewMode = "grid",
}: ProductCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [campaignSlug, setCampaignSlug] = useState<string | null>(null);
  const [showVariantDialog, setShowVariantDialog] = useState(false);
  const [variants, setVariants] = useState<any[]>([]);
  const [loadingVariants, setLoadingVariants] = useState(false);

  const { addItem, openCart, sessionId, setSessionId } = useCartStore();

  // Generate session ID for non-logged-in users
  useEffect(() => {
    if (!sessionId) {
      const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
      setSessionId(newSessionId);
    }
  }, [sessionId, setSessionId]);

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
      product.special_price,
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

  const handleAddToCart = async () => {
    setLoadingVariants(true);
    try {
      // Fetch product variants
      const response = await fetch(
        `/api/admin/products/${product._id}/variants`,
      );
      const data = await response.json();

      if (data.success && data.data.variants) {
        const variantsData = data.data.variants;
        console.log("variantsData", variantsData);
        // Fetch attributes for each variant
        const variantsWithAttributes = await Promise.all(
          variantsData.map(async (variant: any) => {
            try {
              if (variant.variant_type === "variant") {
                const attrResponse = await fetch(
                  `/api/admin/products/variants/${variant._id}/attributes`,
                );
                const attrData = await attrResponse.json();
                return {
                  ...variant,
                  attributes: attrData.data?.attributes || [],
                };
              }
              return { ...variant, attributes: [] };
            } catch (error) {
              console.error(
                `Error fetching attributes for variant ${variant._id}:`,
                error,
              );
              return { ...variant, attributes: [] };
            }
          }),
        );

        setVariants(variantsWithAttributes);

        if (variantsWithAttributes.length > 0) {
          // Check if only base variant exists (no actual variants)
          const hasActualVariants = variantsWithAttributes.some(
            (v: any) => v.variant_type !== "base",
          );

          if (!hasActualVariants && variantsWithAttributes.length === 1) {
            // Only base variant, add directly without dialog
            const defaultVariant = variantsWithAttributes[0];
            await handleAddVariantToCart(defaultVariant, 1);
          } else {
            // Has variants, show dialog
            setShowVariantDialog(true);
          }
        } else {
          // No variants at all
          toast.error("This product has no available variants");
        }
      }
    } catch (error) {
      console.error("Error fetching variants:", error);
      toast.error("Failed to load product variants");
    } finally {
      setLoadingVariants(false);
    }
  };

  const handleAddVariantToCart = async (variant: any, quantity: number) => {
    try {
      const cartItem = {
        product_variant_id: variant._id,
        product_id: {
          _id: product._id,
          title: product.title,
          slug: product.slug,
          images: product.images,
          regular_price: product.regular_price,
          special_price: product.special_price,
          is_add_to_cart: product.is_add_to_cart,
          payment_option: product.payment_option,
          partial_payment_amount: product.partial_payment_amount,
        },
        quantity,
        variant_price: variant.regular_price,
        variant_special_price: variant.special_price,
        variant_image: variant.image_url?.[0],
        selected_attributes: variant.attributes?.map((attr: any) => ({
          attribute_id: attr.attribute_id._id,
          attribute_item_id: attr.attribute_item_id._id,
          attribute_name: attr.attribute_id.attribute_name,
          item_name: attr.attribute_item_id.item_name,
        })),
      };

      // Add to local cart store
      addItem(cartItem);

      // Sync with backend
      await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          product_variant_id: variant._id,
          product_id: product._id,
          quantity,
          session_id: sessionId,
          selected_attributes: cartItem.selected_attributes,
        }),
      });

      toast.success("Added to cart successfully!");
      openCart();
    } catch (error) {
      console.error("Error adding to cart:", error);
      toast.error("Failed to add to cart");
    }
  };

  const badge = getBadgeForProduct(product, index);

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

              {/* Price and Buttons */}
              <div className="mt-auto">
                <div className="flex items-center gap-1 mb-2">
                  <span className="font-bold text-primary">
                    {formatPrice(
                      product.special_price || product.regular_price,
                    )}
                  </span>
                  {product.special_price &&
                    product.special_price < product.regular_price && (
                      <span className="text-xs text-gray-500 line-through">
                        {formatPrice(product.regular_price)}
                      </span>
                    )}
                </div>

                {/* Show both buttons if cart is enabled */}
                {product.is_add_to_cart ? (
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs px-2 py-1 h-7 flex-1"
                      onClick={handleAddToCart}
                      disabled={loadingVariants}
                    >
                      {loadingVariants ? (
                        <Loader2 className="w-3 h-3  animate-spin" />
                      ) : (
                        <ShoppingCart className="w-3 h-3 " />
                      )}
                      {loadingVariants ? "..." : "Add to Cart"}
                    </Button>
                    <Link
                      href={`${
                        product.is_campaigned_product
                          ? `/product/${product.slug}`
                          : `/products/${product.slug}`
                      }`}
                      className="flex-1"
                    >
                      <Button
                        size="sm"
                        className="text-xs px-2 py-1 h-7 w-full bg-primary hover:bg-primary/90 transition-colors"
                        onClick={() => setIsLoading(true)}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        ) : (
                          <FaMoneyBill className="w-3 h-3 mr-1" />
                        )}
                        Buy
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <Link
                    href={`${
                      product.is_campaigned_product
                        ? `/product/${product.slug}`
                        : `/products/${product.slug}`
                    }`}
                  >
                    <Button
                      size="sm"
                      className="text-xs px-2 py-1 h-7 w-full bg-primary hover:bg-primary/90 transition-colors"
                      onClick={() => setIsLoading(true)}
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <Loader2 className="w-3 h-3  animate-spin" />
                      ) : (
                        <FaMoneyBill className="w-3 h-3 " />
                      )}
                      {isLoading ? "Loading..." : "Buy Now"}
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </CardContent>
        </div>
      </Card>

      {/* Variant Selection Dialog */}
      <VariantSelectionDialog
        isOpen={showVariantDialog}
        onClose={() => setShowVariantDialog(false)}
        product={product}
        variants={variants}
        onAddToCart={handleAddVariantToCart}
      />
    </motion.div>
  );
}
