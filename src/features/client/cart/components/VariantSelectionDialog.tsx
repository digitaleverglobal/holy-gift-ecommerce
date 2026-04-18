"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";

interface VariantAttribute {
  _id: string;
  attribute_id: {
    _id: string;
    attribute_name: string;
  };
  attribute_item_id: {
    _id: string;
    item_name: string;
  };
}

interface ProductVariant {
  _id: string;
  product_id: string;
  regular_price: number;
  special_price?: number;
  stock_quantity: number;
  variant_type: string;
  image_url?: string[];
  attributes?: VariantAttribute[];
}

interface VariantSelectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  product: {
    _id: string;
    title: string;
    slug: string;
    images: string[];
    regular_price: number;
    special_price?: number;
  };
  variants: ProductVariant[];
  onAddToCart: (variant: ProductVariant, quantity: number) => void;
}

export function VariantSelectionDialog({
  isOpen,
  onClose,
  product,
  variants,
  onAddToCart,
}: VariantSelectionDialogProps) {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    null,
  );
  const [quantity, setQuantity] = useState(1);
  console.log("variants", variants);
  useEffect(() => {
    if (variants.length > 0 && !selectedVariant) {
      setSelectedVariant(variants[0]);
    }
  }, [variants, selectedVariant]);

  useEffect(() => {
    if (!isOpen) {
      setQuantity(1);
      setSelectedVariant(null);
    }
  }, [isOpen]);

  const handleIncrement = () => {
    if (selectedVariant && quantity < selectedVariant.stock_quantity) {
      setQuantity(quantity + 1);
    }
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  const handleAddToCart = () => {
    if (selectedVariant) {
      onAddToCart(selectedVariant, quantity);
      onClose();
    }
  };

  const currentPrice = selectedVariant
    ? selectedVariant.special_price || selectedVariant.regular_price
    : product.special_price || product.regular_price;

  const originalPrice = selectedVariant
    ? selectedVariant.regular_price
    : product.regular_price;

  const hasDiscount = currentPrice < originalPrice;
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Select Product Variant</DialogTitle>
          <DialogDescription>
            Choose your preferred variant and quantity
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Product Info */}
          <div className="flex gap-4">
            <div className="relative w-24 h-24 rounded-lg overflow-hidden bg-gray-100">
              <Image
                src={getFullUrl(
                  selectedVariant?.image_url?.[0] || product.images[0],
                )}
                alt={product.title}
                fill
                className="object-cover"
              />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg">{product.title}</h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="font-bold text-primary text-xl">
                  ৳{currentPrice.toLocaleString()}
                </span>
                {hasDiscount && (
                  <span className="text-sm text-gray-500 line-through">
                    ৳{originalPrice.toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Variant Selection */}
          {variants.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Available Variants</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-64 overflow-y-auto">
                {variants
                  .filter((variant) => {
                    // Filter out base variants if there are actual variants
                    if (variants.length > 1) {
                      return variant.variant_type !== "base";
                    }
                    return true;
                  })
                  .map((variant) => {
                    const isSelected = selectedVariant?._id === variant._id;
                    const variantPrice =
                      variant.special_price || variant.regular_price;

                    return (
                      <div
                        key={variant._id}
                        onClick={() => setSelectedVariant(variant)}
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex justify-between items-start">
                            {variant.attributes &&
                              variant.attributes.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {variant.attributes.map((attr, index) => (
                                    <Badge
                                      key={index}
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      {attr.attribute_item_id?.item_name ||
                                        "N/A"}
                                    </Badge>
                                  ))}
                                </div>
                              )}

                            <p className="font-semibold text-sm">
                              BDT {variantPrice.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Quantity Selector */}
          {/* <div className="space-y-2">
            <label className="text-sm font-medium">Quantity:</label>
            <div className="flex items-center gap-4">
              <div className="flex items-center border rounded-lg">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleDecrement}
                  disabled={quantity <= 1}
                  className="h-10 w-10"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="px-4 font-medium min-w-[3rem] text-center">
                  {quantity}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleIncrement}
                  disabled={
                    !selectedVariant ||
                    quantity >= selectedVariant.stock_quantity
                  }
                  className="h-10 w-10"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {selectedVariant && (
                <span className="text-sm text-gray-500">
                  {selectedVariant.stock_quantity} available
                </span>
              )}
            </div>
          </div> */}

          {/* Total Price */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <span className="font-medium">Total:</span>
            <span className="font-bold text-xl text-primary">
              ৳{(currentPrice * quantity).toLocaleString()}
            </span>
          </div>

          {/* Add to Cart Button */}
          <Button
            onClick={handleAddToCart}
            disabled={!selectedVariant || selectedVariant.stock_quantity === 0}
            className="w-full bg-gradient-to-br from-emerald-600 via-emerald-400 to-emerald-600 text-white hover:from-emerald-700 hover:via-emerald-500 hover:to-emerald-700"
            size="lg"
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            Add to Cart
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
