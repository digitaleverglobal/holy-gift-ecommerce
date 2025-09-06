"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2 } from "lucide-react";
import { CartItemType } from "../types/pos.types";

interface CartItemProps {
  item: CartItemType;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onUpdateDiscount: (id: string, discount: number) => void;
  onRemove: (id: string) => void;
}

export function CartItem({
  item,
  onUpdateQuantity,
  onUpdateDiscount,
  onRemove,
}: CartItemProps) {
  const [quantity, setQuantity] = useState(item.quantity.toString());
  const [discount, setDiscount] = useState(item.discount.toString());

  // Sync with prop changes
  useEffect(() => {
    setQuantity(item.quantity.toString());
  }, [item.quantity]);

  useEffect(() => {
    setDiscount(item.discount.toString());
  }, [item.discount]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
    }).format(price / 100);
  };

  const handleQuantityChange = (value: string) => {
    setQuantity(value);
    const numValue = parseInt(value) || 1;
    onUpdateQuantity(item.id, Math.max(1, numValue));
  };

  const handleDiscountChange = (value: string) => {
    setDiscount(value);
    const numValue = parseFloat(value) || 0;
    onUpdateDiscount(item.id, Math.max(0, Math.min(100, numValue)));
  };

  const price = item.variant.special_price || item.variant.regular_price;
  const baseSubtotal = price * item.quantity;
  const discountAmount = (baseSubtotal * item.discount) / 100;
  const finalSubtotal = baseSubtotal - discountAmount;

  return (
    <div className="border-b border-gray-200 pb-4 last:border-b-0">
      <div className="grid grid-cols-14 gap-2 items-start justify-center">
        {/* Product Info */}
        <div className="col-span-12 sm:col-span-4">
          <h4 className="font-medium text-xs text-gray-900 line-clamp-2">
            {item.variant.product_id.title}
          </h4>
          <p className="text-xs text-gray-500 mt-1">
            Price: {formatPrice(price)}
          </p>
          {/* <p className="text-xs text-gray-500">SKU: {item.variant.SKU}</p> */}
        </div>

        {/* Variation - Currently n/a */}
        <div className="col-span-6 sm:col-span-2">
          <span className="text-xs text-gray-500">
            {item.variant.variant_type ? item.variant.variant_type : "Base"}
          </span>
        </div>

        {/* Quantity */}
        <div className="col-span-6 sm:col-span-2">
          <Input
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => handleQuantityChange(e.target.value)}
            className="h-8 text-xs text-center"
          />
        </div>

        {/* Discount */}
        <div className="col-span-6 sm:col-span-2">
          <div className="flex items-center justify-center">
            <Input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={discount}
              onChange={(e) => handleDiscountChange(e.target.value)}
              className="h-8 text-xs text-center"
            />
          </div>
        </div>

        {/* Subtotal & Actions */}
        <div className="col-span-6 sm:col-span-3 flex flex-col items-center gap-1">
          <span className="text-sm font-semibold text-gray-900">
            {formatPrice(finalSubtotal)}
          </span>
        </div>
        <div className="sm:col-span-1">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => onRemove(item.id)}
            className="h-6 w-6 p-0"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
