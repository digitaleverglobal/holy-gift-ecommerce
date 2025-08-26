"use client";

import { useState } from "react";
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
import { Search, X, ShoppingCart, Package } from "lucide-react";

interface Product {
  id: string;
  name: string;
  image: string;
  sku: string;
  category: string;
  variants?: Array<{
    id: string;
    sku: string;
    attributes: Array<{
      name: string;
      value: string;
    }>;
  }>;
}

interface ProductSearchProps {
  products: Product[];
  onSelect: (product: Product) => void;
  onSelectMultiple?: (products: Product[]) => void; // Added bulk selection callback
  onClose: () => void;
  isBulkMode?: boolean; // Added bulk mode flag
}

export default function ProductSearch({
  products,
  onSelect,
  onSelectMultiple,
  onClose,
  isBulkMode = false,
}: ProductSearchProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<Product[]>([]); // Added selected products state

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleProductToggle = (product: Product, checked: boolean) => {
    if (checked) {
      setSelectedProducts((prev) => [...prev, product]);
    } else {
      setSelectedProducts((prev) => prev.filter((p) => p.id !== product.id));
    }
  };

  const handleAddSelected = () => {
    if (onSelectMultiple && selectedProducts.length > 0) {
      onSelectMultiple(selectedProducts);
      setSelectedProducts([]);
      onClose();
    }
  };

  const handleSingleSelect = (product: Product) => {
    onSelect(product);
    onClose();
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[85vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg ${
                  isBulkMode ? "bg-primary/20" : "bg-primary/20"
                }`}
              >
                {isBulkMode ? (
                  <ShoppingCart className="h-5 w-5 text-primary" />
                ) : (
                  <Search className="h-5 w-5 text-primary" />
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold">
                  {isBulkMode ? "Bulk Product Selection" : "Search Products"}
                </h2>
                <p className="text-sm text-muted-foreground font-normal">
                  {isBulkMode
                    ? "Select multiple products to add at once"
                    : "Choose a single product to add"}
                </p>
              </div>
            </span>
            {/* <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button> */}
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

          {isBulkMode && (
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-secondary/10 to-accent/10 rounded-lg border border-secondary/20">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-secondary" />
                <span className="font-medium">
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
                    <p className="text-sm">Try adjusting your search terms</p>
                  </div>
                </div>
              </div>
            ) : (
              filteredProducts.map((product) => {
                const isSelected = selectedProducts.some(
                  (p) => p.id === product.id
                );

                return (
                  <div
                    key={product.id}
                    className={`flex items-center gap-4 p-4 border rounded-lg transition-all duration-200 ${
                      isBulkMode
                        ? `cursor-pointer hover:bg-secondary/5 ${
                            isSelected
                              ? "bg-secondary/10 border-secondary/30"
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
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) =>
                          handleProductToggle(product, checked as boolean)
                        }
                        className="data-[state=checked]:bg-secondary data-[state=checked]:border-secondary"
                      />
                    )}

                    <img
                      src={
                        product.image || "/placeholder.svg?height=60&width=60"
                      }
                      alt={product.name}
                      className="w-15 h-15 object-cover rounded-lg shadow-sm border-2 border-primary/20"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">
                        {product.name}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        SKU: {product.sku}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge
                          variant="outline"
                          className="bg-gradient-to-r from-accent/10 to-primary/10 border-accent/30"
                        >
                          {product.category}
                        </Badge>
                        {product.variants && product.variants.length > 0 && (
                          <Badge variant="secondary" className="text-xs">
                            {product.variants.length} variants
                          </Badge>
                        )}
                      </div>
                    </div>

                    {!isBulkMode && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="hover:bg-primary hover:text-primary-foreground bg-transparent"
                      >
                        Select
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
