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
import { getVariantsForCombo } from "../lib/api/productService";
import { toast } from "sonner";

interface ProductVariantForCombo {
  _id: string;
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: number;
  variant_type: string;
  barcode?: string;
  product_id: {
    _id: string;
    title: string;
    SKU: string;
    images?: string[];
    slug?: string;
  };
  attributes?: Array<{
    attribute_name?: string;
    attribute_item_name?: string;
  }>;
  display_name: string;
}

interface ProductSelectorProps {
  selectedProducts: string[];
  onSelectionChange: (variantIds: string[]) => void;
  excludeId?: string;
}

export default function ProductSelector({
  selectedProducts,
  onSelectionChange,
  excludeId,
}: ProductSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [variants, setVariants] = useState<ProductVariantForCombo[]>([]);
  const [selectedVariantsData, setSelectedVariantsData] = useState<
    ProductVariantForCombo[]
  >([]);
  const [loading, setLoading] = useState(false);

  // Fetch variants for selection
  const fetchVariants = async (search?: string) => {
    setLoading(true);
    try {
      const response = await getVariantsForCombo({
        search,
        limit: 100,
        excludeId,
      });
      setVariants(response.data.variants);
    } catch (error) {
      console.error("Error fetching variants:", error);
      toast.error("Failed to fetch product variants");
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchVariants();
  }, [excludeId]);

  // Fetch variants for selected IDs to show their names
  useEffect(() => {
    const fetchSelectedVariants = async () => {
      if (selectedProducts.length === 0) {
        setSelectedVariantsData([]);
        return;
      }

      try {
        const response = await getVariantsForCombo({ limit: 200 });
        const allVariants = response.data.variants;
        const selected = allVariants.filter((v) =>
          selectedProducts.includes(v._id)
        );
        setSelectedVariantsData(selected);
      } catch (error) {
        console.error("Error fetching selected variants:", error);
      }
    };

    fetchSelectedVariants();
  }, [selectedProducts]);

  const handleSelect = (variantId: string) => {
    const newSelection = selectedProducts.includes(variantId)
      ? selectedProducts.filter((id) => id !== variantId)
      : [...selectedProducts, variantId];

    onSelectionChange(newSelection);
  };

  const handleRemove = (variantId: string) => {
    onSelectionChange(selectedProducts.filter((id) => id !== variantId));
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    fetchVariants(value);
  };

  return (
    <div className="space-y-4">
      {/* Selected Variants Display */}
      {selectedVariantsData.length > 0 && (
        <div className="space-y-2">
          <label className="text-sm font-medium">Selected Products:</label>
          <div className="flex flex-wrap gap-2">
            {selectedVariantsData.map((variant) => (
              <Badge
                key={variant._id}
                variant="secondary"
                className="flex items-center gap-2 px-3 py-1"
              >
                <span className="truncate max-w-[200px]">
                  {variant.display_name}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => handleRemove(variant._id)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Variant Selector */}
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
                  {variants.map((variant) => (
                    <CommandItem
                      key={variant._id}
                      value={variant.display_name}
                      onSelect={() => handleSelect(variant._id)}
                      className="flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex-1">
                        <div className="font-medium">
                          {variant.display_name}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {variant.SKU} | ৳
                          {variant.special_price || variant.regular_price}
                          {variant.special_price && (
                            <span className="line-through ml-1 text-xs">
                              ৳{variant.regular_price}
                            </span>
                          )}
                          {" | Stock: "}
                          {variant.stock}
                        </div>
                      </div>
                      <Check
                        className={`ml-2 h-4 w-4 ${
                          selectedProducts.includes(variant._id)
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
