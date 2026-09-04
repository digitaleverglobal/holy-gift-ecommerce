"use client";

import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Minus,
  Plus,
  X,
  ShoppingCart,
  Package,
  Loader2,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCartStore } from "@/store/cart-store";
import { useCartWithDetails } from "@/hooks/useCartWithDetails";
import { getFullUrl } from "@/lib/uploadToCloud";
import { toast } from "sonner";

export function CartSidebar() {
  const {
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    sessionId,
    setSessionId,
  } = useCartStore();

  const { items, loading, error, getTotal } = useCartWithDetails();
  const [freeDeliveryQuote, setFreeDeliveryQuote] = useState<{
    is_free_delivery: boolean;
    free_delivery_reason: "product" | "cart_total" | null;
    threshold_amount: number;
    amount_remaining: number;
    merchandise_subtotal: number;
  } | null>(null);

  // Generate session ID for non-logged-in users
  useEffect(() => {
    if (!sessionId) {
      const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
      setSessionId(newSessionId);
    }
  }, [sessionId, setSessionId]);

  useEffect(() => {
    if (!isOpen || items.length === 0) {
      setFreeDeliveryQuote(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: items.map((item) => ({
              product_id: item.product_id._id,
              product_variant_id: item.product_variant_id,
              quantity: item.quantity,
            })),
            delivery_location: "outside_dhaka",
          }),
          signal: controller.signal,
        });
        const result = await response.json();
        if (result.success) setFreeDeliveryQuote(result.data);
      } catch (quoteError) {
        if (!(quoteError instanceof DOMException && quoteError.name === "AbortError")) {
          setFreeDeliveryQuote(null);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, items]);

  const handleRemoveItem = async (variantId: string) => {
    try {
      removeItem(variantId);

      // Call API to remove from database
      const params = new URLSearchParams({
        product_variant_id: variantId,
      });

      if (sessionId) {
        params.append("session_id", sessionId);
      }

      await fetch(`/api/cart?${params.toString()}`, {
        method: "DELETE",
      });

      toast.success("Item removed from cart");
    } catch (error) {
      console.error("Error removing item:", error);
      toast.error("Failed to remove item");
    }
  };

  const handleUpdateQuantity = async (
    variantId: string,
    newQuantity: number,
  ) => {
    try {
      updateQuantity(variantId, newQuantity);

      // Call API to update in database
      await fetch("/api/cart", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          product_variant_id: variantId,
          quantity: newQuantity,
          session_id: sessionId,
        }),
      });
    } catch (error) {
      console.error("Error updating quantity:", error);
      toast.error("Failed to update quantity");
    }
  };

  const total = getTotal();
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Sheet open={isOpen} onOpenChange={closeCart}>
      <SheetContent className="w-full sm:max-w-lg flex flex-col">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Shopping Cart
            {itemCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </Badge>
            )}
          </SheetTitle>
          <SheetDescription>
            Review your items and proceed to checkout
          </SheetDescription>
        </SheetHeader>

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
            <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
            <p className="text-sm text-gray-500">Loading cart...</p>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
            <Package className="h-16 w-16 text-red-300 mb-4" />
            <h3 className="text-lg font-semibold mb-2 text-red-600">
              Error loading cart
            </h3>
            <p className="text-sm text-gray-500 mb-6">{error}</p>
            <Button onClick={closeCart} variant="outline">
              Close
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
            <Package className="h-16 w-16 text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Your cart is empty</h3>
            <p className="text-sm text-gray-500 mb-6">
              Add items to get started
            </p>
            <Button onClick={closeCart} variant="outline">
              Continue Shopping
            </Button>
          </div>
        ) : (
          <div className="px-4">
            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto py-4">
              <div className="space-y-4">
                {items.map((item) => {
                  const price =
                    item.variant_special_price ||
                    item.variant_price ||
                    item.product_id.special_price ||
                    item.product_id.regular_price;
                  const originalPrice =
                    item.variant_price || item.product_id.regular_price;
                  const hasDiscount = price < originalPrice;

                  const variantText = item.selected_attributes
                    ?.map((attr) => attr.item_name)
                    .join(" / ");

                  return (
                    <div
                      key={item.product_variant_id}
                      className="flex gap-4 p-3 border rounded-lg bg-gradient-to-tr from-white to-gray-50"
                    >
                      {/* Product Image */}
                      <div className="relative w-20 h-20 rounded-md overflow-hidden bg-gray-100 flex-shrink-0">
                        <Image
                          src={getFullUrl(
                            item.variant_image || item.product_id.images[0],
                          )}
                          alt={item.product_id.title}
                          fill
                          className="object-cover"
                        />
                      </div>

                      {/* Product Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm line-clamp-2">
                              {item.product_id.title}
                            </h4>
                            {variantText && (
                              <p className="text-xs text-gray-500 mt-1">
                                {variantText}
                              </p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 flex-shrink-0"
                            onClick={() =>
                              handleRemoveItem(item.product_variant_id)
                            }
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>

                        {/* Price */}
                        <div className="flex items-center gap-2 mt-2">
                          <span className="font-semibold text-primary">
                            ৳{price.toLocaleString()}
                          </span>
                          {hasDiscount && (
                            <span className="text-xs text-gray-500 line-through">
                              ৳{originalPrice.toLocaleString()}
                            </span>
                          )}
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex items-center border rounded">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() =>
                                handleUpdateQuantity(
                                  item.product_variant_id,
                                  item.quantity - 1,
                                )
                              }
                              disabled={item.quantity <= 1}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="px-3 text-sm font-medium min-w-[2rem] text-center">
                              {item.quantity}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() =>
                                handleUpdateQuantity(
                                  item.product_variant_id,
                                  item.quantity + 1,
                                )
                              }
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          <span className="text-sm text-gray-600">
                            = ৳{(price * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cart Footer */}
            <div className="border-t pt-4 space-y-4">
              {freeDeliveryQuote && (
                <div
                  className={`rounded-xl border px-4 py-3 shadow-sm ${
                    freeDeliveryQuote.is_free_delivery
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : "border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-900"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-white/70 p-2">
                      <Truck className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold">
                      {freeDeliveryQuote.is_free_delivery
                        ? freeDeliveryQuote.free_delivery_reason === "product"
                          ? "Your cart contains a free-delivery product!"
                          : "Your cart qualifies for free delivery!"
                        : `Add BDT ${freeDeliveryQuote.amount_remaining.toLocaleString(
                            "en-BD",
                            { minimumFractionDigits: 2, maximumFractionDigits: 2 },
                          )} more for free delivery!`}
                    </p>
                  </div>
                  {!freeDeliveryQuote.is_free_delivery &&
                    freeDeliveryQuote.threshold_amount > 0 && (
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-amber-200">
                        <div
                          className="h-full rounded-full bg-amber-600 transition-all duration-300"
                          style={{
                            width: `${Math.min(
                              100,
                              (freeDeliveryQuote.merchandise_subtotal /
                                freeDeliveryQuote.threshold_amount) *
                                100,
                            )}%`,
                          }}
                        />
                      </div>
                    )}
                </div>
              )}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">৳{total.toLocaleString()}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Total</span>
                  <span className="font-bold text-xl text-primary">
                    ৳{total.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Button
                  variant="outline"
                  className="w-full bg-gradient-to-br from-gray-200 via-gray-300 to-gray-200 text-gray-700"
                  onClick={closeCart}
                >
                  Continue Shopping
                </Button>
                <Button
                  className="w-full bg-gradient-to-br from-emerald-600 via-emerald-400 to-emerald-600 text-white"
                  size="lg"
                  onClick={() => {
                    closeCart();
                    window.location.href = "/checkout";
                  }}
                >
                  Proceed to Checkout
                </Button>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
