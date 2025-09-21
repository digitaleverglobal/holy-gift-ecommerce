"use client";

import { useEffect, useState, useCallback } from "react";
import {
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
  UseFormGetValues,
  FieldErrors,
  UseFieldArrayReturn,
} from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Plus, Trash2, ShoppingCart, Package, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { Label } from "@/components/ui/label";
import { OrderFormData } from "../types/order-form";
import { toast } from "sonner";
import ProductSearch from "@/features/admin/purchase/components/ProductSearch";
import { ProductWithVariant } from "@/features/admin/purchase/types/purchase.types";

interface ProductsTableProps {
  register: UseFormRegister<OrderFormData>;
  setValue: UseFormSetValue<OrderFormData>;
  watch: UseFormWatch<OrderFormData>;
  getValues: UseFormGetValues<OrderFormData>;
  errors: FieldErrors<OrderFormData>;
  fields: UseFieldArrayReturn<OrderFormData, "products", "id">["fields"];
  append: UseFieldArrayReturn<OrderFormData, "products", "id">["append"];
  remove: UseFieldArrayReturn<OrderFormData, "products", "id">["remove"];
  calculateTotals: () => void;
}

export default function ProductsTable({
  register,
  setValue,
  watch,
  getValues,
  errors,
  fields,
  append,
  remove,
  calculateTotals,
}: ProductsTableProps) {
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [searchMode, setSearchMode] = useState<"single" | "bulk">("single");

  const watchedProducts = watch("products");

  const updateSubtotal = useCallback(
    (index: number) => {
      try {
        const product = getValues(`products.${index}`);
        if (
          product &&
          product.unitPrice !== undefined &&
          product.quantity !== undefined
        ) {
          let subtotal = product.unitPrice * product.quantity;

          // Apply discount
          if (product.discount && product.discount > 0) {
            if (product.discountType === "percentage") {
              subtotal = subtotal - (subtotal * product.discount) / 100;
            } else {
              subtotal = subtotal - product.discount;
            }
          }

          setValue(`products.${index}.subtotal`, subtotal, {
            shouldValidate: true,
          });
          calculateTotals();
        }
      } catch (error) {
        console.error("Error updating subtotal:", error);
        toast.error("Error updating subtotal. Please try again.");
      }
    },
    [setValue, getValues, calculateTotals]
  );

  const handleProductSelect = useCallback(
    (product: ProductWithVariant) => {
      try {
        const price = product.special_price || product.regular_price;
        append({
          productId: product.product_id._id,
          variantId: product._id,
          name: product.product_id.title,
          image: product.product_id.images?.[0] || "/productPlaceholder.png",
          variation: product.variant_type || "Simple",
          sku: product.SKU,
          quantity: 1,
          unitPrice: price,
          discount: 0,
          discountType: "amount",
          subtotal: price,
        });
        setShowProductSearch(false);
        calculateTotals();
      } catch (error) {
        console.error("Error selecting product:", error);
        toast.error("Error adding product. Please try again.");
      }
    },
    [append, calculateTotals]
  );

  const handleBulkProductSelect = useCallback(
    (products: ProductWithVariant[]) => {
      try {
        products.forEach((product) => {
          const price = product.special_price || product.regular_price;
          append({
            productId: product.product_id._id,
            variantId: product._id,
            name: product.product_id.title,
            image: product.product_id.images?.[0] || "/productPlaceholder.png",
            variation: product.variant_type || "Simple",
            sku: product.SKU,
            quantity: 1,
            unitPrice: price,
            discount: 0,
            discountType: "amount",
            subtotal: price,
          });
        });
        setShowProductSearch(false);
        calculateTotals();
      } catch (error) {
        console.error("Error selecting bulk products:", error);
        toast.error("Error adding bulk products. Please try again.");
      }
    },
    [append, calculateTotals]
  );

  useEffect(() => {
    calculateTotals();
  }, [calculateTotals]);

  return (
    <div className="space-y-6">
      {/* Search Products Card */}
      <Card className="gradient-card shadow-card border-dashed border-primary/30 border-2 py-2">
        <CardHeader className="border-b border-border/50">
          <CardTitle className="flex items-center gap-3 text-2xl">
            <div className="p-2 rounded-lg bg-primary/20">
              <Search className="h-6 w-6 text-primary" />
            </div>
            Search Products
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Label className="text-base font-semibold flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                Search Product (Single)
              </Label>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start h-12 text-left bg-gradient-to-r from-background to-muted/50 border-2 border-dashed border-primary/30 hover:border-primary/60 hover:bg-primary/5 transition-all duration-300"
                onClick={() => {
                  setSearchMode("single");
                  setShowProductSearch(true);
                }}
              >
                <Search className="h-5 w-5 mr-3 text-primary" />
                <span className="text-muted-foreground">
                  Click to search products...
                </span>
              </Button>
            </div>
            <div className="space-y-3">
              <Label className="text-base font-semibold flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                Search Product (Bulk Variation)
              </Label>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start h-12 text-left bg-gradient-to-r from-background to-muted/50 border-2 border-dashed border-primary/30 hover:border-primary/60 hover:bg-primary/5 transition-all duration-300"
                onClick={() => {
                  setSearchMode("bulk");
                  setShowProductSearch(true);
                }}
              >
                <ShoppingCart className="h-5 w-5 mr-3 text-primary" />
                <span className="text-muted-foreground">
                  Click to select multiple products...
                </span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ProductSearch Modal */}
      {showProductSearch && (
        <ProductSearch
          onSelect={handleProductSelect}
          onSelectMultiple={handleBulkProductSelect}
          onClose={() => setShowProductSearch(false)}
          isBulkMode={searchMode === "bulk"}
        />
      )}

      {/* Products Table */}
      <Card className="gradient-card shadow-card border-2 border-dashed border-primary/30 pt-2 pb-0">
        <CardHeader className="border-b border-border/50">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-3 text-2xl">
              <div className="p-2 rounded-lg bg-primary/20">
                <ShoppingCart className="h-6 w-6 text-primary" />
              </div>
              Listed Products
            </CardTitle>
            {fields.length > 0 && (
              <Badge
                variant="secondary"
                className="px-4 py-2 text-sm font-semibold bg-gradient-to-r from-primary to-primary text-white"
              >
                {fields.length} {fields.length === 1 ? "item" : "items"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-2 border-primary/20 bg-white">
                  <th className="text-left p-4 font-semibold">Name</th>
                  <th className="text-left p-4 font-semibold">Image</th>
                  <th className="text-left p-4 font-semibold">Variation</th>
                  <th className="text-left p-4 font-semibold">SKU</th>
                  <th className="text-left p-4 font-semibold">Unit Price*</th>
                  <th className="text-left p-4 font-semibold">Quantity*</th>
                  <th className="text-left p-4 font-semibold">Discount*</th>
                  <th className="text-left p-4 font-semibold">Subtotal*</th>
                  <th className="text-left p-4 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {fields.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-16">
                      <div className="flex flex-col items-center justify-center space-y-4">
                        <div className="p-6 rounded-full bg-gradient-to-br from-primary/20 to-primary/20">
                          <Package className="h-12 w-12 text-primary" />
                        </div>
                        <div className="space-y-2">
                          <h3 className="text-xl font-semibold">
                            No products added yet
                          </h3>
                          <p className="text-muted-foreground max-w-md">
                            Use the search functionality above to find and add
                            products to your order.
                          </p>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setShowProductSearch(true)}
                          className="gradient-primary text-primary-foreground hover:opacity-90 hover:scale-105 transition-all duration-300 shadow-elevated"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Your First Product
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  fields.map((field, index) => (
                    <tr
                      key={field.id}
                      className="border-b border-border/50 hover:bg-muted/30 transition-colors"
                    >
                      <td className="p-4 font-medium">{field.name}</td>
                      <td className="p-4">
                        <Image
                          src={field.image || "/productPlaceholder.png"}
                          alt={field.name || "Product"}
                          height={60}
                          width={60}
                          className="w-12 h-12 object-cover rounded-lg border-2 border-primary/20"
                        />
                      </td>
                      <td className="p-4">
                        <Badge
                          variant="outline"
                          className="bg-gradient-to-r from-primary/10 to-primary/10 border-primary/30"
                        >
                          {field.variation || "Simple"}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                          {field.sku.length > 10
                            ? field.sku.substring(0, 10) + "..."
                            : field.sku}
                        </code>
                      </td>
                      <td className="p-4">
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          className="w-28"
                          {...register(`products.${index}.unitPrice`, {
                            valueAsNumber: true,
                            onChange: () => updateSubtotal(index),
                          })}
                        />
                        {errors.products?.[index]?.unitPrice && (
                          <p className="text-destructive text-xs">
                            {errors.products[index]?.unitPrice?.message}
                          </p>
                        )}
                      </td>
                      <td className="p-4">
                        <Input
                          type="number"
                          min="1"
                          className="w-24"
                          {...register(`products.${index}.quantity`, {
                            valueAsNumber: true,
                            onChange: () => updateSubtotal(index),
                          })}
                        />
                        {errors.products?.[index]?.quantity && (
                          <p className="text-destructive text-xs">
                            {errors.products[index]?.quantity?.message}
                          </p>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            min="0"
                            className="w-20"
                            {...register(`products.${index}.discount`, {
                              valueAsNumber: true,
                              onChange: () => updateSubtotal(index),
                            })}
                          />
                          <Select
                            onValueChange={(value) => {
                              setValue(
                                `products.${index}.discountType`,
                                value as "amount" | "percentage"
                              );
                              updateSubtotal(index);
                            }}
                            value={watch(`products.${index}.discountType`)}
                          >
                            <SelectTrigger className="w-16">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="amount">৳</SelectItem>
                              <SelectItem value="percentage">%</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </td>
                      <td className="p-4 text-primary font-medium">
                        ৳
                        {watchedProducts[index]?.subtotal?.toFixed(2) || "0.00"}
                      </td>
                      <td className="p-4">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            remove(index);
                            calculateTotals();
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {errors.products?.root && (
            <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-destructive font-medium">
                {errors.products.root.message}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
