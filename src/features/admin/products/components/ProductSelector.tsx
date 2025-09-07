"use client";

import { useState, useEffect } from "react";
import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Product } from "../types/products.types";
import { getProductsForCombo } from "../lib/api/productService";
import { toast } from "sonner";

interface ProductSelectorProps {
  selectedProducts: string[];
  onSelectionChange: (productIds: string[]) => void;
  excludeId?: string;
}

export default function ProductSelector({
  selectedProducts,
  onSelectionChange,
  excludeId,
}: ProductSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductsData, setSelectedProductsData] = useState<Product[]>(
    []
  );
  const [loading, setLoading] = useState(false);

  // Fetch products for selection
  const fetchProducts = async (search?: string) => {
    setLoading(true);
    try {
      const response = await getProductsForCombo({
        search,
        limit: 50,
        excludeId,
      });
      setProducts(response.data.products);
    } catch (error) {
      console.error("Error fetching products:", error);
      toast.error("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchProducts();
  }, [excludeId]);

  // Fetch products for selected IDs to show their names
  useEffect(() => {
    const fetchSelectedProducts = async () => {
      if (selectedProducts.length === 0) {
        setSelectedProductsData([]);
        return;
      }

      try {
        const response = await getProductsForCombo({ limit: 100 });
        const allProducts = response.data.products;
        const selected = allProducts.filter((p) =>
          selectedProducts.includes(p._id)
        );
        setSelectedProductsData(selected);
      } catch (error) {
        console.error("Error fetching selected products:", error);
      }
    };

    fetchSelectedProducts();
  }, [selectedProducts]);

  const handleSelect = (productId: string) => {
    const newSelection = selectedProducts.includes(productId)
      ? selectedProducts.filter((id) => id !== productId)
      : [...selectedProducts, productId];

    onSelectionChange(newSelection);
  };

  const handleRemove = (productId: string) => {
    onSelectionChange(selectedProducts.filter((id) => id !== productId));
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    fetchProducts(value);
  };

  return (
    <div className="space-y-4">
      {/* Selected Products Display */}
      {selectedProductsData.length > 0 && (
        <div className="space-y-2">
          <label className="text-sm font-medium">Selected Products:</label>
          <div className="flex flex-wrap gap-2">
            {selectedProductsData.map((product) => (
              <Badge
                key={product._id}
                variant="secondary"
                className="flex items-center gap-2 px-3 py-1"
              >
                <span className="truncate max-w-[200px]">{product.title}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => handleRemove(product._id)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Product Selector */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Add Products to Combo:</label>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={open}
              className="w-full justify-between"
            >
              <span className="truncate">
                {selectedProducts.length > 0
                  ? `${selectedProducts.length} product(s) selected`
                  : "Select products for combo..."}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-full p-0" align="start">
            <Command>
              <CommandInput
                placeholder="Search products..."
                value={searchTerm}
                onValueChange={handleSearch}
              />
              <CommandEmpty>
                {loading ? "Loading..." : "No products found."}
              </CommandEmpty>
              <CommandGroup>
                <ScrollArea className="h-60">
                  {products.map((product) => (
                    <CommandItem
                      key={product._id}
                      value={product.title}
                      onSelect={() => handleSelect(product._id)}
                      className="flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex-1">
                        <div className="font-medium">{product.title}</div>
                        <div className="text-sm text-muted-foreground">
                          SKU: {product.SKU} | $
                          {(product.regular_price / 100).toFixed(2)}
                        </div>
                      </div>
                      <Check
                        className={`ml-2 h-4 w-4 ${
                          selectedProducts.includes(product._id)
                            ? "opacity-100"
                            : "opacity-0"
                        }`}
                      />
                    </CommandItem>
                  ))}
                </ScrollArea>
              </CommandGroup>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {selectedProducts.length > 0 && (
        <div className="text-sm text-muted-foreground">
          {selectedProducts.length} product(s) selected for this combo
        </div>
      )}
    </div>
  );
}
