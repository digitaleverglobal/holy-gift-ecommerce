"use client";

import React, { useState, useCallback, useTransition } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  CartItemType,
  PaginationInfo,
  ProductVariant,
} from "../types/pos.types";
import { Cart } from "./Cart";
import { ProductGrid } from "./ProductGrid";

interface POSInterfaceProps {
  variants: ProductVariant[];
  pagination: PaginationInfo;
}

export function POSInterface({ variants, pagination }: POSInterfaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [cartItems, setCartItems] = useState<CartItemType[]>([]);
  const [barcodeSearch, setBarcodeSearch] = useState("");

  // Get current search from URL
  const currentSearch = searchParams.get("search") || "";

  const generateCartId = () => {
    return `cart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  // Update URL with new search params
  const updateQuery = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value) {
        params.delete(key);
      } else {
        params.set(key, value);
      }

      // Reset to page 1 when searching
      if (key === "search") {
        params.delete("page");
      }

      startTransition(() => {
        router.push(`?${params.toString()}`, { scroll: false });
      });
    },
    [searchParams, router]
  );

  const handleSearch = useCallback(
    (query: string) => {
      updateQuery("search", query || null);
    },
    [updateQuery]
  );

  const handlePageChange = useCallback(
    (page: number) => {
      updateQuery("page", page.toString());
    },
    [updateQuery]
  );

  const addToCart = useCallback(
    (variant: ProductVariant) => {
      try {
        // Check if item already exists in cart
        const existingItemIndex = cartItems.findIndex(
          (item) => item.variant._id === variant._id
        );

        if (existingItemIndex >= 0) {
          // Update quantity of existing item
          const updatedItems = [...cartItems];
          updatedItems[existingItemIndex].quantity += 1;
          setCartItems(updatedItems);
          toast.success("Item quantity updated in cart");
        } else {
          // Add new item to cart
          const newItem: CartItemType = {
            id: generateCartId(),
            variant,
            quantity: 1,
            discount: 0,
            subtotal: variant.special_price || variant.regular_price,
          };
          setCartItems((prev) => [...prev, newItem]);
          toast.success("Item added to cart");
        }
      } catch (error) {
        console.error("Error adding item to cart:", error);
        toast.error("Failed to add item to cart");
      }
    },
    [cartItems]
  );

  const updateQuantity = useCallback((id: string, quantity: number) => {
    try {
      setCartItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, quantity: Math.max(1, quantity) } : item
        )
      );
    } catch (error) {
      console.error("Error updating quantity:", error);
      toast.error("Failed to update quantity");
    }
  }, []);

  const updateDiscount = useCallback((id: string, discount: number) => {
    try {
      setCartItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, discount: Math.min(100, Math.max(0, discount)) }
            : item
        )
      );
    } catch (error) {
      console.error("Error updating discount:", error);
      toast.error("Failed to update discount");
    }
  }, []);

  const removeFromCart = useCallback((id: string) => {
    try {
      setCartItems((prev) => prev.filter((item) => item.id !== id));
      toast.success("Item removed from cart");
    } catch (error) {
      console.error("Error removing item:", error);
      toast.error("Failed to remove item");
    }
  }, []);

  const clearCart = useCallback(() => {
    try {
      setCartItems([]);
      toast.success("Cart cleared");
    } catch (error) {
      console.error("Error clearing cart:", error);
      toast.error("Failed to clear cart");
    }
  }, []);

  const handleOrderNow = useCallback(() => {
    try {
      if (cartItems.length === 0) {
        toast.error("Cart is empty");
        return;
      }

      const orderData = {
        items: cartItems.map((item) => ({
          variant_id: item.variant._id,
          product_title: item.variant.product_id.title,
          sku: item.variant.SKU,
          quantity: item.quantity,
          discount: item.discount,
          price: item.variant.special_price || item.variant.regular_price,
          subtotal: (() => {
            const price =
              item.variant.special_price || item.variant.regular_price;
            const baseSubtotal = price * item.quantity;
            const discountAmount = (baseSubtotal * item.discount) / 100;
            return baseSubtotal - discountAmount;
          })(),
        })),
        total: cartItems.reduce((total, item) => {
          const price =
            item.variant.special_price || item.variant.regular_price;
          const baseSubtotal = price * item.quantity;
          const discountAmount = (baseSubtotal * item.discount) / 100;
          return total + (baseSubtotal - discountAmount);
        }, 0),
        timestamp: new Date().toISOString(),
      };

      console.log("Order Data:", orderData);
      toast.success("Order processed! Check console for details.");

      // Clear cart after successful order
      setCartItems([]);
    } catch (error) {
      console.error("Error processing order:", error);
      toast.error("Failed to process order");
    }
  }, [cartItems]);

  const renderPagination = () => {
    const { page, totalPages } = pagination;

    if (totalPages <= 1) return null;

    const maxVisiblePages = 5;
    let startPage = Math.max(1, page - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    const pages = Array.from(
      { length: endPage - startPage + 1 },
      (_, i) => startPage + i
    );

    return (
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">
          Showing {(page - 1) * pagination.limit + 1} to{" "}
          {Math.min(page * pagination.limit, pagination.total)} of{" "}
          {pagination.total} results
        </div>

        <div className="flex items-center space-x-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(page - 1)}
            disabled={page === 1 || isPending}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {pages.map((pageNum) => (
            <Button
              key={pageNum}
              variant={pageNum === page ? "default" : "outline"}
              size="sm"
              onClick={() => handlePageChange(pageNum)}
              disabled={isPending}
              className={
                pageNum === page ? "bg-teal-600 hover:bg-teal-700" : ""
              }
            >
              {pageNum}
            </Button>
          ))}

          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(page + 1)}
            disabled={page === totalPages || isPending}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen flex gap-4  bg-gray-50">
      {/* Left Panel - Cart */}
      <div className="w-2/4 min-w-[400px]">
        <Cart
          items={cartItems}
          onUpdateQuantity={updateQuantity}
          onUpdateDiscount={updateDiscount}
          onRemove={removeFromCart}
          onOrderNow={handleOrderNow}
          onClearCart={clearCart}
          barcodeSearch={barcodeSearch}
          onBarcodeSearchChange={setBarcodeSearch}
        />
      </div>

      {/* Right Panel - Products */}
      <div className="flex-1 flex flex-col ">
        <Card className="flex-1 flex flex-col bg-amber-100">
          <CardHeader>
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
              <CardTitle>Products</CardTitle>

              {/* Search and Filters */}
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by product name"
                    defaultValue={currentSearch}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Debounce search
                      const timeoutId = setTimeout(() => {
                        handleSearch(value);
                      }, 300);

                      return () => clearTimeout(timeoutId);
                    }}
                    className="pl-10 w-full sm:w-64 bg-white"
                  />
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col">
            <div className="flex-1 overflow-y-auto mb-4">
              <ProductGrid
                variants={variants}
                onAddToCart={addToCart}
                loading={isPending}
              />
            </div>

            {/* Pagination */}
            <div className="border-t pt-4">{renderPagination()}</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
