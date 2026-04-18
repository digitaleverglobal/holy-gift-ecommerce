"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Product } from "../types/profitLoss";

interface ProductSelectorProps {
  products: Product[];
  onProductSelect: (product: Product) => void;
  selectedProductIds: string[];
}

export function ProductSelector({
  products,
  onProductSelect,
  selectedProductIds,
}: ProductSelectorProps) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");

  // Debug log to see what products are being passed
  useEffect(() => {
    console.log("ProductSelector received products:", products);
    console.log("Available products count:", products.length);
  }, [products]);

  const availableProducts = products.filter(
<<<<<<< HEAD
    (p) => !selectedProductIds.includes(p._id)
=======
    (p) => !selectedProductIds.includes(p._id),
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
  );

  console.log("Available products after filtering:", availableProducts);

  const handleSelect = (productId: string) => {
    const product = products.find((p) => p._id === productId);
    if (product) {
      onProductSelect(product);
      setValue("");
      setOpen(false);
    }
  };

  return (
    <div className="flex flex-col space-y-2">
      <label className="text-sm font-medium text-gray-700">
        Add Product Variant
      </label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
<<<<<<< HEAD
            className="w-[300px] justify-between"
=======
            className="w-full justify-between"
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
          >
            {value
              ? products.find((product) => product._id === value)?.title ||
                products.find((product) => product._id === value)?.product_id
                  ?.title
              : "Select product variant..."}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
<<<<<<< HEAD
        <PopoverContent className="w-[300px] p-0">
=======
        <PopoverContent className="w-md p-0">
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
          <Command>
            <CommandInput placeholder="Search product variants..." />
            <CommandList>
              <CommandEmpty>No product variant found.</CommandEmpty>
              <CommandGroup>
                {availableProducts.map((product) => (
                  <CommandItem
                    key={product._id}
                    value={product._id}
                    onSelect={() => handleSelect(product._id)}
                    className="flex items-center justify-between"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {product?.title || product?.product_id?.title}
                        {product?.variant_type === "variant" && " (Variant)"}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        SKU: {product.SKU} | Stock: {product.stock}
                        {product?.special_price &&
                          ` | Price: ৳${product.special_price}`}
                      </span>
                    </div>
                    <Check
                      className={cn(
                        "ml-auto h-4 w-4",
<<<<<<< HEAD
                        value === product._id ? "opacity-100" : "opacity-0"
=======
                        value === product._id ? "opacity-100" : "opacity-0",
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
                      )}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
