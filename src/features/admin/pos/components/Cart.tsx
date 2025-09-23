"use client";
import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ShoppingCart,
  RotateCcw,
  Receipt,
  FileChartColumnIncreasing,
} from "lucide-react";
import { CartItemType } from "../types/pos.types";
import { CartItem } from "./CartItem";

interface CartProps {
  items: CartItemType[];
  onUpdateQuantity: (id: string, quantity: number) => void;
  onUpdateDiscount: (id: string, discount: number) => void;
  onRemove: (id: string) => void;
  onOrderNow: () => void;
  onClearCart: () => void;
  barcodeSearch: string;
  onBarcodeSearchChange: (value: string) => void;
  onViewReport: () => void;
}

export function Cart({
  items,
  onUpdateQuantity,
  onUpdateDiscount,
  onRemove,
  onOrderNow,
  onClearCart,
  barcodeSearch,
  onBarcodeSearchChange,
  onViewReport,
}: CartProps) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
    }).format(price);
  };

  const calculateTotal = () => {
    return items.reduce((total, item) => {
      const price = item.variant.special_price || item.variant.regular_price;
      const baseSubtotal = price * item.quantity;
      const discountAmount = (baseSubtotal * item.discount) / 100;
      return total + (baseSubtotal - discountAmount);
    }, 0);
  };

  const total = calculateTotal();

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-4 flex-shrink-0">
        <CardTitle className="flex items-center gap-2 text-md">
          <ShoppingCart className="h-5 w-5" />
          Cart ({items.length})
        </CardTitle>

        {/* Barcode Search */}
        {/* <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search product by scan barcode"
            value={barcodeSearch}
            onChange={(e) => onBarcodeSearchChange(e.target.value)}
            className="pl-10"
          />
        </div> */}
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-4 pt-0 overflow-hidden">
        {/* Cart Header */}
        {items.length > 0 && (
          <div className="grid grid-cols-14 gap-2 text-xs font-semibold text-gray-600 border-b pb-2 mb-4 flex-shrink-0">
            <div className="col-span-4">Product</div>
            <div className="col-span-2">Variation</div>
            <div className="col-span-2">Qty</div>
            <div className="col-span-2">Discount(%)</div>
            <div className="col-span-2 text-right">Subtotal</div>
          </div>
        )}

        {/* Cart Items - Scrollable with fixed height */}
        <div className="flex-1 overflow-y-auto space-y-2 min-h-0 max-h-[calc(100vh-400px)]">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-500">
              <ShoppingCart className="h-16 w-16 mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">Cart is empty</h3>
              <p className="text-sm">Add products from the catalog</p>
            </div>
          ) : (
            items.map((item) => (
              <CartItem
                key={item.id}
                item={item}
                onUpdateQuantity={onUpdateQuantity}
                onUpdateDiscount={onUpdateDiscount}
                onRemove={onRemove}
              />
            ))
          )}
        </div>

        {/* Cart Footer - Fixed at Bottom */}
        <div className="border-t pt-4 mt-4 space-y-4 flex-shrink-0 bg-white">
          {items.length > 0 && (
            <>
              {/* Product Total */}
              <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-1">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-green-800">
                    Product Total
                  </span>
                  <span className="font-medium text-md text-green-900">
                    {formatPrice(total)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 flex gap-2 ">
                <Button
                  onClick={onOrderNow}
                  className="w-fit bg-emerald-600 hover:bg-emerald-700 text-white"
                  size="sm"
                >
                  <Receipt className="h-4 w-4 mr-2" />
                  Order Now
                </Button>
                <Button
                  onClick={onClearCart}
                  variant="outline"
                  size="sm"
                  className="text-orange-600 border-orange-300 hover:bg-orange-50"
                >
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  Clear Cart
                </Button>
                <Button
                  onClick={onViewReport}
                  variant="outline"
                  size="sm"
                  className="w-fit text-gray-600 border-blue-300 hover:bg-blue-50"
                >
                  <FileChartColumnIncreasing className="h-4 w-4 mr-2" />
                  View Current Report
                </Button>

                {/* <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={onClearCart}
                    variant="outline"
                    size="sm"
                    className="text-orange-600 border-orange-300 hover:bg-orange-50"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Return/Exchange
                  </Button>
                  <Button variant="outline" size="sm" className="text-gray-600">
                    Save Order
                  </Button>
                </div> */}
              </div>
            </>
          )}

          {/* View Current Report - Always visible */}

          {items.length === 0 && (
            <Button
              onClick={onViewReport}
              variant="outline"
              size="lg"
              className="bg-[#201f1feb] text-white  w-fit px-4"
            >
              <FileChartColumnIncreasing className="h-4 w-4 " />
              View Current Report
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
