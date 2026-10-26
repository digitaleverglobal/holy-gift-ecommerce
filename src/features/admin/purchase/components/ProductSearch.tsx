"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, ShoppingCart, Package } from "lucide-react";
import Image from "next/image";
import { getProductVariants } from "../lib/api/purchase.api";
import { ProductWithVariant } from "../types/purchase.types";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ProductSearchProps {
  onSelect: (product: ProductWithVariant) => void;
  onSelectMultiple?: (products: ProductWithVariant[]) => void;
  onClose: () => void;
  isBulkMode?: boolean;
  /** Also list variants whose parent product is inactive (e.g. gift pickers). */
  includeInactive?: boolean;
}

export default function ProductSearch({
  onSelect,
  onSelectMultiple,
  onClose,
  isBulkMode = false,
  includeInactive = false,
}: ProductSearchProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<
    ProductWithVariant[]
  >([]);
  const [products, setProducts] = useState<ProductWithVariant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(true);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getProductVariants(
        1,
        10,
        "created_at",
        "desc",
        undefined,
        searchTerm,
        includeInactive
      );
      console.log("Fetched products:", response.data.variants);
      setProducts(
        response.data.variants.map((variant: any) => ({
          ...variant,
          stock:
            typeof variant.stock === "string"
              ? Number(variant.stock)
              : variant.stock,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch products");
      console.error("Error fetching products:", err);
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    const debounceTimer = setTimeout(fetchProducts, 300);
    return () => clearTimeout(debounceTimer);
  }, [fetchProducts]);

  const handleClose = useCallback(() => {
    console.log("Dialog closing");
    setIsOpen(false);
    onClose();
  }, [onClose]);

  const filteredProducts = products.filter(
    (product) =>
      product.product_id.title
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      product.SKU.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleProductToggle = useCallback(
    (product: ProductWithVariant, checked: boolean) => {
      console.log(
        "Before toggle - selectedProducts:",
        selectedProducts.map((p) => p.SKU)
      );
      setSelectedProducts((prev) => {
        if (checked) {
          // Only add if not already selected, using SKU as unique key
          if (!prev.some((p) => p.SKU === product.SKU)) {
            return [...prev, product];
          }
          return prev;
        }
        return prev.filter((p) => p.SKU !== product.SKU);
      });
      console.log(
        "After toggle - selectedProducts:",
        selectedProducts.map((p) => p.SKU)
      );
    },
    [selectedProducts]
  );

  const handleAddSelected = useCallback(() => {
    console.log(
      "Bulk select:",
      selectedProducts.map((p) => p.SKU)
    );
    if (onSelectMultiple && selectedProducts.length > 0) {
      onSelectMultiple(selectedProducts);
      setSelectedProducts([]);
      handleClose();
    }
  }, [onSelectMultiple, selectedProducts, handleClose]);

  const handleSingleSelect = useCallback(
    (product: ProductWithVariant) => {
      console.log("Single select:", product.SKU);
      onSelect(product);
      handleClose();
    },
    [onSelect, handleClose]
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-5xl max-h-[85vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20">
                {isBulkMode ? (
                  <ShoppingCart className="h-5 w-5 text-primary" />
                ) : (
                  <Search className="h-5 w-5 text-primary" />
                )}
              </div>
              <div>
                <h2 className="text-xl font-semibold">
                  {isBulkMode ? "Bulk Product Selection" : "Search Products"}
                </h2>
                <p className="text-sm text-muted-foreground font-normal">
                  {isBulkMode
                    ? "Select multiple products to add at once"
                    : "Choose a single product to add"}
                </p>
              </div>
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by product name or SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-12 border-2 focus-visible:!ring-0 focus-visible:!ring-transparent focus-visible:!border-gray-200 focus:!outline-none"
            />
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 min-h-[60vh] bg-gradient-to-br from-background to-muted/20 rounded-lg">
              <div className="relative h-12 w-12">
                {/* Outer ring with subtle pulse */}
                <div className="absolute inset-0 rounded-full bg-primary/10 animate-pulse"></div>
                {/* Spinner with gradient */}
                <div className="h-12 w-12 rounded-full border-4 border-t-4 border-primary/30 border-t-primary animate-spin"></div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <span className="text-sm font-medium text-foreground animate-fade-in">
                  Loading products
                </span>
                <div className="flex gap-1">
                  <span className="h-1 w-1 bg-primary rounded-full animate-bounce [animation-delay:0ms]"></span>
                  <span className="h-1 w-1 bg-primary rounded-full animate-bounce [animation-delay:150ms]"></span>
                  <span className="h-1 w-1 bg-primary rounded-full animate-bounce [animation-delay:300ms]"></span>
                </div>
              </div>
            </div>
          ) : error ? (
            <div className="text-center py-12 text-red-500">
              <p className="font-medium">Error: {error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchProducts}
                className="mt-2"
              >
                Retry
              </Button>
            </div>
          ) : (
            <>
              {isBulkMode && (
                <div className="flex items-center justify-between p-4 bg-gradient-to-r from-secondary/10 to-accent/10 rounded-lg border border-secondary/20">
                  <div className="flex items-center gap-2">
                    <Package className="h-5 w-5 text-primary" />
                    <span className="font-medium text-xs">
                      {selectedProducts.length} product
                      {selectedProducts.length !== 1 ? "s" : ""} selected
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedProducts([])}
                      disabled={selectedProducts.length === 0}
                    >
                      Clear All
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleAddSelected}
                      disabled={selectedProducts.length === 0}
                      className="gradient-primary text-primary-foreground"
                    >
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      Add Selected ({selectedProducts.length})
                    </Button>
                  </div>
                </div>
              )}

              <div className="max-h-96 overflow-y-auto space-y-2">
                {filteredProducts.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <div className="flex flex-col items-center space-y-4">
                      <div className="p-4 rounded-full bg-muted">
                        <Search className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium">No products found</p>
                        <p className="text-sm">
                          Try adjusting your search terms
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  filteredProducts.map((product, index) => {
                    const isSelected = selectedProducts.some(
                      (p) => p.SKU === product.SKU
                    );

                    return (
                      <div
                        key={`product-${product.product_id._id}-${index}`}
                        className={`flex items-center gap-4 p-4 border rounded-lg transition-all duration-200 ${
                          isBulkMode
                            ? `cursor-pointer hover:bg-secondary/5 ${
                                isSelected
                                  ? "bg-secondary border-secondary/30"
                                  : "hover:bg-gray-50"
                              }`
                            : "hover:bg-gray-50 cursor-pointer"
                        }`}
                        onClick={() => {
                          if (isBulkMode) {
                            handleProductToggle(product, !isSelected);
                          } else {
                            handleSingleSelect(product);
                          }
                        }}
                      >
                        {isBulkMode && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center"
                          >
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={(checked) => {
                                handleProductToggle(
                                  product,
                                  checked as boolean
                                );
                              }}
                              className={`data-[state=checked]:bg-amber-600 data-[state=checked]:border-secondary `}
                            />
                          </div>
                        )}

                        <Image
                          src={
                            getFullUrl(product?.image_url?.[0]) ||
                            "/productPlaceholder.png"
                          }
                          height={60}
                          width={60}
                          alt={product.product_id.title || "Product"}
                          className="w-15 h-15 object-cover rounded-lg shadow-sm border-2 border-primary/20"
                        />
                        <div className="flex-1">
                          <h3 className="font-semibold text-foreground">
                            {product.product_id?.title}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            SKU: {product?.SKU}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge
                              variant="outline"
                              className="bg-gradient-to-r from-accent/10 to-primary/10 border-accent/30"
                            >
                              {product.product_unit}
                            </Badge>
                            {(product.product_id as any)?.status ===
                              "inactive" && (
                              <Badge className="text-xs bg-red-500 text-white">
                                Inactive
                              </Badge>
                            )}
                            {product.variant_attributes &&
                              product.variant_attributes.length > 0 && (
                                <Badge
                                  variant="secondary"
                                  className="text-xs bg-purple-500 text-white"
                                >
                                  {product.variant_attributes.join(", ")}
                                </Badge>
                              )}
                          </div>
                        </div>

                        {!isBulkMode && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="hover:bg-primary hover:text-primary-foreground bg-transparent"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSingleSelect(product);
                            }}
                          >
                            Select
                          </Button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
