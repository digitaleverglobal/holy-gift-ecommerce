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
import { Search } from "lucide-react";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ProductVariant {
  _id: string;
  SKU: string;
  regular_price: number;
  special_price: number;
  stock: number;
  image_url?: string;
  product_id: {
    _id: string;
    title: string;
    images: string[];
  };
  product_unit?: string;
  variant_type?: string;
}

interface ProductSearchProps {
  onProductSelect: (product: ProductVariant) => void;
  onClose: () => void;
}

export function ProductSearch({
  onProductSelect,
  onClose,
}: ProductSearchProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState<ProductVariant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(true);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(
        `/api/admin/products/variants?search=${encodeURIComponent(
          searchTerm
        )}&limit=20`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }

      const data = await response.json();
      setProducts(
        data.data?.variants?.map((variant: any) => ({
          ...variant,
          stock:
            typeof variant.stock === "string"
              ? Number(variant.stock)
              : variant.stock,
        })) || []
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
    setIsOpen(false);
    onClose();
  }, [onClose]);

  const handleSingleSelect = useCallback(
    (product: ProductVariant) => {
      onProductSelect(product);
      handleClose();
    },
    [onProductSelect, handleClose]
  );

  const filteredProducts = products.filter(
    (product) =>
      product.product_id.title
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      product.SKU.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20">
                <Search className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">Search Products</h2>
                <p className="text-sm text-muted-foreground font-normal">
                  Choose a product to add to the pre-order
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
              className="pl-10 h-12 border-2 focus:border-primary/50"
            />
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 min-h-[60vh] bg-gradient-to-br from-background to-muted/20 rounded-lg">
              <div className="relative h-12 w-12">
                <div className="absolute inset-0 rounded-full bg-primary/10 animate-pulse"></div>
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
            <div className="max-h-96 overflow-y-auto space-y-2">
              {filteredProducts.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <div className="flex flex-col items-center space-y-4">
                    <div className="p-4 rounded-full bg-muted">
                      <Search className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium">No products found</p>
                      <p className="text-sm">Try adjusting your search terms</p>
                    </div>
                  </div>
                </div>
              ) : (
                filteredProducts.map((product, index) => (
                  <div
                    key={`product-${product.product_id._id}-${index}`}
                    className="flex items-center gap-4 p-4 border rounded-lg transition-all duration-200 hover:bg-gray-50 cursor-pointer"
                    onClick={() => handleSingleSelect(product)}
                  >
                    <Image
                      src={
                        getFullUrl(product.product_id?.images?.[0]) ||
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
                          Stock: {product.stock}
                        </Badge>
                        {product.product_unit && (
                          <Badge
                            variant="outline"
                            className="bg-gradient-to-r from-accent/10 to-primary/10 border-accent/30"
                          >
                            {product.product_unit}
                          </Badge>
                        )}
                        {product.variant_type && (
                          <Badge
                            variant="secondary"
                            className="text-xs bg-purple-500 text-white"
                          >
                            {product.variant_type}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm font-semibold text-green-600">
                          ৳{product.special_price || product.regular_price}
                        </span>
                        {product.special_price &&
                          product.special_price !== product.regular_price && (
                            <span className="text-xs text-gray-500 line-through">
                              ৳{product.regular_price}
                            </span>
                          )}
                      </div>
                    </div>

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
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
