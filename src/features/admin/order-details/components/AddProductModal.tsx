"use client";

import { useState, useEffect } from "react";
import { Search, Package, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { getProductVariants } from "../server/getProductVarient";
import { formatCurrency } from "@/utils/formatCurrency";
import { useDebounce } from "@/hook/useDebounce";
import type { IProductVariantForModal } from "../types/product-variant";
import { getEffectivePrice, getProductImage } from "../types/product-variant";
import { getFullUrl } from "@/lib/uploadToCloud";

interface IAddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddProduct: (variant: IProductVariantForModal, quantity: number) => void;
}

export function AddProductModal({
  isOpen,
  onClose,
  onAddProduct,
}: IAddProductModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [variants, setVariants] = useState<IProductVariantForModal[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedVariant, setSelectedVariant] =
    useState<IProductVariantForModal | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Load product variants
  const loadVariants = async (
    search: string = "",
    pageNum: number = 1,
    append: boolean = false
  ) => {
    setLoading(true);
    try {
      const result = await getProductVariants({
        search,
        page: pageNum,
        limit: 20,
      });

      if (result.success && result.data) {
        if (append) {
          setVariants((prev) => [...prev, ...result.data!]);
        } else {
          setVariants(result.data);
        }
        setHasMore(result.pagination?.hasNext || false);
      } else {
        console.error("Failed to load variants:", result.error);
      }
    } catch (error) {
      console.error("Error loading variants:", error);
    } finally {
      setLoading(false);
    }
  };

  // Load initial data and handle search
  useEffect(() => {
    if (isOpen) {
      setPage(1);
      loadVariants(debouncedSearchTerm, 1, false);
    }
  }, [isOpen, debouncedSearchTerm]);

  // Load more data for pagination
  const loadMore = () => {
    if (!loading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      loadVariants(debouncedSearchTerm, nextPage, true);
    }
  };

  // Handle variant selection
  const handleVariantSelect = (variant: IProductVariantForModal) => {
    setSelectedVariant(variant);
  };

  // Handle add product
  const handleAddProduct = () => {
    if (selectedVariant && quantity > 0) {
      onAddProduct(selectedVariant, quantity);
      // Reset modal state
      setSelectedVariant(null);
      setQuantity(1);
      setSearchTerm("");
      onClose();
    }
  };

  // Reset state when modal closes
  const handleClose = () => {
    setSelectedVariant(null);
    setQuantity(1);
    setSearchTerm("");
    setVariants([]);
    setPage(1);
    onClose();
  };
  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-full md:max-w-6xl  max-h-[90vh] overflow-y-auto flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Add Product to Order
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 flex-1 min-h-0">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search products by name, SKU, or barcode..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Product Selection */}
          <div className="flex gap-4 flex-1 min-h-0">
            {/* Product List */}
            <div className="flex-1 border rounded-lg">
              <div className="p-3 border-b bg-gray-50">
                <h3 className="font-medium text-sm">
                  Available Products ({variants.length})
                </h3>
              </div>

              <ScrollArea className="h-11/12">
                <div className="p-2 space-y-2">
                  {loading && variants.length === 0 ? (
                    <div className="flex items-center justify-center p-8">
                      <div className="text-gray-500">Loading products...</div>
                    </div>
                  ) : variants.length === 0 ? (
                    <div className="flex items-center justify-center p-8">
                      <div className="text-gray-500">No products found</div>
                    </div>
                  ) : (
                    variants.map((variant) => (
                      <Card
                        key={variant._id}
                        className={`p-3 cursor-pointer transition-colors hover:bg-gray-50 ${
                          selectedVariant?._id === variant._id
                            ? "ring-2 ring-blue-500 bg-blue-50"
                            : ""
                        }`}
                        onClick={() => handleVariantSelect(variant)}
                      >
                        <div className="flex items-center gap-3">
                          {/* Product Image */}
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-gray-200 flex-shrink-0">
                            <Image
                              src={
                                getFullUrl(getProductImage(variant)) ||
                                "/placeholder.svg"
                              }
                              alt={
                                variant.product?.title ||
                                variant.SKU ||
                                "Product"
                              }
                              fill
                              className="object-cover"
                              sizes="48px"
                              onError={(e) => {
                                // Set fallback image on error
                                (e.target as HTMLImageElement).src =
                                  "/placeholder.svg";
                              }}
                            />
                          </div>

                          {/* Product Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="font-medium text-sm truncate">
                                  {variant.product?.title || "Unknown Product"}
                                </h4>
                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                  <Badge variant="outline" className="text-xs">
                                    {variant.SKU || "No SKU"}
                                  </Badge>
                                  <span className="text-xs text-gray-500">
                                    Stock: {variant.stock || 0}
                                  </span>
                                  {variant.attributes &&
                                    variant.attributes.length > 0 && (
                                      <>
                                        {variant.attributes.map((attr) => (
                                          <Badge
                                            key={attr._id}
                                            variant="secondary"
                                            className="text-xs"
                                          >
                                            {attr.item_name}
                                          </Badge>
                                        ))}
                                      </>
                                    )}
                                </div>
                              </div>

                              <div className="text-right flex-shrink-0">
                                <div className="font-medium text-sm">
                                  {formatCurrency(getEffectivePrice(variant))}
                                </div>
                                {variant.special_price &&
                                  variant.special_price > 0 && (
                                    <div className="text-xs text-gray-500 line-through">
                                      {formatCurrency(variant.regular_price)}
                                    </div>
                                  )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}

                  {/* Load More Button */}
                  {hasMore && (
                    <div className="flex justify-center p-4">
                      <Button
                        variant="outline"
                        onClick={loadMore}
                        disabled={loading}
                        className="w-full"
                      >
                        {loading ? "Loading..." : "Load More"}
                      </Button>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Selected Product Details */}
            <div className="w-80 border rounded-lg">
              <div className="p-3 border-b bg-gray-50">
                <h3 className="font-medium text-sm">Selected Product</h3>
              </div>

              <div className="p-4">
                {selectedVariant ? (
                  <div className="space-y-4">
                    {/* Product Image */}
                    <div className="relative w-full h-32 rounded-lg overflow-hidden border border-gray-200">
                      <Image
                        src={getFullUrl(getProductImage(selectedVariant))}
                        alt={
                          selectedVariant.product?.title ||
                          selectedVariant.SKU ||
                          "Product"
                        }
                        fill
                        className="object-cover"
                        sizes="320px"
                        onError={(e) => {
                          // Set fallback image on error
                          (e.target as HTMLImageElement).src =
                            "/placeholder.svg";
                        }}
                      />
                    </div>

                    {/* Product Details */}
                    <div>
                      <h4 className="font-medium">
                        {selectedVariant.product?.title || "Unknown Product"}
                      </h4>
                      <div className="mt-1 space-y-1 text-sm text-gray-600">
                        {/* <div className="flex items-center justify-between"> */}
                        <div>SKU: {selectedVariant.SKU || "No SKU"}</div>
                        <div>
                          Stock: {selectedVariant.stock || 0}{" "}
                          {selectedVariant.product_unit || "units"}
                        </div>
                        {/* </div> */}
                        {/* <div>
                          Unit: {selectedVariant.product_unit || "units"}
                        </div> */}
                        {selectedVariant.barcode && (
                          <div>Barcode: {selectedVariant.barcode}</div>
                        )}
                        {selectedVariant.attributes &&
                          selectedVariant.attributes.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {selectedVariant.attributes.map((attr) => (
                                <Badge
                                  key={attr._id}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {attr.item_name}
                                </Badge>
                              ))}
                            </div>
                          )}
                      </div>
                    </div>

                    {/* Price */}
                    <div className="px-3 py-1 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">
                          Unit Price:
                        </span>
                        <div className="text-right">
                          <div className="font-medium">
                            {formatCurrency(getEffectivePrice(selectedVariant))}
                          </div>
                          {selectedVariant.special_price &&
                            selectedVariant.special_price > 0 && (
                              <div className="text-xs text-gray-500 line-through">
                                {formatCurrency(selectedVariant.regular_price)}
                              </div>
                            )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-end justify-between gap-2">
                      {/* Quantity Input */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Quantity
                        </label>
                        <Input
                          type="number"
                          min="1"
                          max={selectedVariant.stock}
                          value={quantity}
                          onChange={(e) =>
                            setQuantity(
                              Math.max(1, parseInt(e.target.value) || 1)
                            )
                          }
                          className="max-w-16"
                        />
                      </div>

                      {/* Total */}
                      <div className="px-3 flex-1 py-[6px] bg-blue-50 rounded-md border">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-blue-900">
                            Total:
                          </span>
                          <span className="font-bold text-blue-900">
                            {formatCurrency(
                              getEffectivePrice(selectedVariant) * quantity
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                    {/* <div className="flex items-center justify-between">
                      <label className="block text-sm font-medium text-gray-700 ">
                        Quantity
                      </label>
                      <Input
                        type="number"
                        min="1"
                        max={selectedVariant.stock}
                        value={quantity}
                        onChange={(e) =>
                          setQuantity(
                            Math.max(1, parseInt(e.target.value) || 1)
                          )
                        }
                        className="w-1/2"
                      />
                    </div>

                    
                    <div className="px-3 py-1 bg-blue-50 rounded-lg border">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-blue-900">
                          Total:
                        </span>
                        <span className="font-bold text-blue-900">
                          {formatCurrency(
                            getEffectivePrice(selectedVariant) * quantity
                          )}
                        </span>
                      </div>
                    </div> */}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-64 text-gray-500">
                    <div className="text-center">
                      <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>Select a product to view details</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              onClick={handleAddProduct}
              disabled={!selectedVariant || quantity < 1}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add to Order
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
