"use client";

import {
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  Loader2,
  Package,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/store/cart-store";
import { useCartWithDetails } from "@/hooks/useCartWithDetails";
import { getFullUrl } from "@/lib/uploadToCloud";
import { toast } from "sonner";
import { useState } from "react";

export default function CartPage() {
  const { removeItem, updateQuantity, sessionId } = useCartStore();
  const { items, loading, error, getTotal } = useCartWithDetails();
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());

  const handleRemoveItem = async (variantId: string) => {
    try {
      // Add to updating set for loading state
      setUpdatingItems((prev) => new Set(prev).add(variantId));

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
    } finally {
      setUpdatingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(variantId);
        return newSet;
      });
    }
  };

  const handleUpdateQuantity = async (
    variantId: string,
    newQuantity: number,
  ) => {
    if (newQuantity < 1) return;

    try {
      // Add to updating set for loading state
      setUpdatingItems((prev) => new Set(prev).add(variantId));

      // Update local state immediately for better UX
      updateQuantity(variantId, newQuantity);

      // Call API to update in database in background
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
    } finally {
      // Remove from updating set
      setUpdatingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(variantId);
        return newSet;
      });
    }
  };

  if (loading) {
    return (
      <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">
            Shopping Cart
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">
            Review items in your cart
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-4 md:gap-6">
          {/* Cart Items Skeleton */}
          <div className="lg:col-span-2 space-y-3 md:space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-3 md:p-4">
                <div className="flex gap-3 md:gap-4">
                  <Skeleton className="w-20 h-20 md:w-24 md:h-24 rounded-md flex-shrink-0" />
                  <div className="flex-1 space-y-2 md:space-y-3">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-6 w-20" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                    <Skeleton className="h-8 w-32" />
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Order Summary Skeleton */}
          <div className="lg:col-span-1">
            <Card className="p-4 md:p-6 sticky top-6">
              <Skeleton className="h-6 w-32 mb-4" />
              <div className="space-y-3">
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Separator />
                <div className="flex justify-between">
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-6 w-28" />
                </div>
              </div>
              <Skeleton className="h-10 w-full mt-6" />
              <Skeleton className="h-10 w-full mt-3" />
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">
            Shopping Cart
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">
            Review items in your cart
          </p>
        </div>
        <div className="flex flex-col items-center justify-center py-12 md:py-16 px-4">
          <Package className="h-12 w-12 md:h-16 md:w-16 text-red-300 mb-4" />
          <h3 className="text-lg md:text-xl font-semibold text-red-600 mb-2 text-center">
            Error loading cart
          </h3>
          <p className="text-sm md:text-base text-gray-600 mb-6 text-center">
            {error}
          </p>
          <Link href="/">
            <Button className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600">
              Continue Shopping
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">
            Shopping Cart
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">
            Review items in your cart
          </p>
        </div>

        <div className="flex flex-col items-center justify-center py-12 md:py-16 px-4">
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center mb-6">
            <ShoppingCart className="w-10 h-10 md:w-12 md:h-12 text-emerald-600" />
          </div>
          <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-2 text-center">
            Your cart is empty
          </h3>
          <p className="text-sm md:text-base text-gray-600 text-center mb-6 max-w-md px-4">
            Looks like you haven't added any items to your cart yet. Start
            shopping to add items!
          </p>
          <Link href="/">
            <Button className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-md">
              Continue Shopping
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const total = getTotal();
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-4  mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-800">Shopping Cart</h1>
        <p className="text-sm sm:text-base text-gray-600 mt-1">
          {itemCount} {itemCount === 1 ? "item" : "items"} in your cart
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-4 md:gap-6">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-3 md:space-y-4">
          {items.map((item) => {
            const price =
              item.variant_special_price ||
              item.variant_price ||
              item.product_id.special_price ||
              item.product_id.regular_price;
            const originalPrice =
              item.variant_price || item.product_id.regular_price;
            const hasDiscount = price < originalPrice;
            const isUpdating = updatingItems.has(item.product_variant_id);

            const variantText = item.selected_attributes
              ?.map((attr) => attr.item_name)
              .filter(Boolean)
              .join(" / ");

            return (
              <Card
                key={item.product_variant_id}
                className={`p-3 md:p-4 bg-gradient-to-bl from-emerald-100 to-white transition-all hover:shadow-md ${isUpdating ? "opacity-60" : ""}`}
              >
                <div className="flex gap-3 md:gap-4">
                  {/* Product Image */}
                  <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-md overflow-hidden bg-gray-100 flex-shrink-0">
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
                    <div className="flex items-start justify-between gap-2 md:gap-4">
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/products/${item.product_id.slug}`}
                          className="font-medium text-sm md:text-base text-gray-900 hover:text-primary line-clamp-2 transition-colors"
                        >
                          {item.product_id.title}
                        </Link>
                        {variantText && (
                          <p className="text-xs md:text-sm text-gray-500 mt-1">
                            {variantText}
                          </p>
                        )}
                      </div>

                      {/* Remove Button */}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 flex-shrink-0 hover:bg-red-50 hover:text-red-600 transition-colors"
                        onClick={() =>
                          handleRemoveItem(item.product_variant_id)
                        }
                        disabled={isUpdating}
                      >
                        {isUpdating ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>

                    {/* Price */}
                    <div className="flex items-center gap-2 mt-2">
                      <span className="font-semibold text-base md:text-lg text-primary">
                        ৳{price.toLocaleString()}
                      </span>
                      {hasDiscount && (
                        <span className="text-xs md:text-sm text-gray-500 line-through">
                          ৳{originalPrice.toLocaleString()}
                        </span>
                      )}
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 mt-3">
                      <div className="flex items-center border rounded-md bg-white">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-gray-100 transition-colors"
                          onClick={() =>
                            handleUpdateQuantity(
                              item.product_variant_id,
                              item.quantity - 1,
                            )
                          }
                          disabled={item.quantity <= 1 || isUpdating}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="px-3 md:px-4 text-sm font-medium min-w-[2.5rem] md:min-w-[3rem] text-center">
                          {item.quantity}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-gray-100 transition-colors"
                          onClick={() =>
                            handleUpdateQuantity(
                              item.product_variant_id,
                              item.quantity + 1,
                            )
                          }
                          disabled={isUpdating}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs md:text-sm text-gray-600">
                          Subtotal:
                        </span>
                        <span className="text-sm md:text-base font-semibold text-gray-900">
                          ৳{(price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <Card className="p-4 md:p-6 sticky top-4 md:top-6 shadow-lg border-2">
            <h2 className="text-lg md:text-xl font-bold text-gray-800 mb-2 flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary" />
              Order Summary
            </h2>

            <div className="space-y-2">
              <div className="flex justify-between text-sm md:text-base">
                <span className="text-gray-600">Subtotal</span>
                <span className="font-medium text-gray-900">
                  ৳{total.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-sm md:text-base">
                <span className="text-gray-600">Shipping</span>
                <span className="text-xs md:text-sm font-medium text-gray-500">
                  At checkout
                </span>
              </div>

              <Separator className="my-2" />

              <div className="flex justify-between items-center bg-gradient-to-r from-emerald-50 to-teal-50 p-3 rounded-lg">
                <span className="font-semibold text-base md:text-lg text-gray-900">
                  Total
                </span>
                <span className="font-bold text-xl md:text-2xl text-primary">
                  ৳{total.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-3 md:mt-3">
              <Link href="/" className="block ">
                <Button
                  variant="outline"
                  className="w-full h-10 md:h-11 text-sm md:text-base bg-gradient-to-br from-amber-100 to-whitehover:bg-gray-50 transition-colors"
                >
                  Continue Shopping
                </Button>
              </Link>
              <Link href="/checkout" className="block ">
                <Button className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-md hover:shadow-lg transition-all h-11 text-sm md:text-base font-semibold">
                  Proceed to Checkout
                </Button>
              </Link>
            </div>
            {/* Trust Badges */}
            <div className="mt-1 pt-4 border-t">
              <div className="flex flex-col gap-2 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-green-600"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>Secure checkout</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-green-600"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>Fast delivery</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-green-600"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>Easy returns</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
