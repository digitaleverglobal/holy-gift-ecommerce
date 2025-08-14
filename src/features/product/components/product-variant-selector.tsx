"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProductVariant } from "../types/product";

interface ProductVariantSelectorProps {
  variants: ProductVariant[];
  selectedVariant: ProductVariant;
  onVariantChange: (variant: ProductVariant) => void;
}

export function ProductVariantSelector({
  variants,
  selectedVariant,
  onVariantChange,
}: ProductVariantSelectorProps) {
  // Group variants by type
  const colors = [
    ...new Set(variants.filter((v) => v.color).map((v) => v.color)),
  ];
  const sizes = [...new Set(variants.filter((v) => v.size).map((v) => v.size))];

  const getVariantByAttributes = (color?: string, size?: string) => {
    return variants.find(
      (v) => (!color || v.color === color) && (!size || v.size === size)
    );
  };

  const handleColorChange = (color: string) => {
    const newVariant = getVariantByAttributes(color, selectedVariant.size);
    if (newVariant) {
      onVariantChange(newVariant);
    }
  };

  const handleSizeChange = (size: string) => {
    const newVariant = getVariantByAttributes(selectedVariant.color, size);
    if (newVariant) {
      onVariantChange(newVariant);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Choose your options</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Color Selection */}
        {colors.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium">Color</h4>
              {selectedVariant.color && (
                <Badge variant="outline">{selectedVariant.color}</Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {colors.map((color) => {
                const variant = getVariantByAttributes(
                  color,
                  selectedVariant.size
                );
                const isSelected = selectedVariant.color === color;
                const isAvailable = variant && variant.stock > 0;

                return (
                  <Button
                    key={color}
                    variant={isSelected ? "default" : "outline"}
                    size="sm"
                    disabled={!isAvailable}
                    onClick={() => handleColorChange(color!)}
                    className="relative"
                  >
                    {color}
                    {!isAvailable && (
                      <div className="absolute inset-0 bg-muted/50 rounded flex items-center justify-center">
                        <span className="text-xs">Out of Stock</span>
                      </div>
                    )}
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        {/* Size Selection */}
        {sizes.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium">Size</h4>
              {selectedVariant.size && (
                <Badge variant="outline">{selectedVariant.size}</Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const variant = getVariantByAttributes(
                  selectedVariant.color,
                  size
                );
                const isSelected = selectedVariant.size === size;
                const isAvailable = variant && variant.stock > 0;

                return (
                  <Button
                    key={size}
                    variant={isSelected ? "default" : "outline"}
                    size="sm"
                    disabled={!isAvailable}
                    onClick={() => handleSizeChange(size!)}
                    className="relative"
                  >
                    {size}
                    {!isAvailable && (
                      <div className="absolute inset-0 bg-muted/50 rounded flex items-center justify-center">
                        <span className="text-xs">Out of Stock</span>
                      </div>
                    )}
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected Variant Info */}
        <div className="pt-4 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Selected:</span>
            <div className="flex items-center space-x-2">
              <span className="font-medium">${selectedVariant.price}</span>
              <span className="text-muted-foreground">•</span>
              <span
                className={
                  selectedVariant.stock > 0 ? "text-green-600" : "text-red-600"
                }
              >
                {selectedVariant.stock > 0
                  ? `${selectedVariant.stock} in stock`
                  : "Out of stock"}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
