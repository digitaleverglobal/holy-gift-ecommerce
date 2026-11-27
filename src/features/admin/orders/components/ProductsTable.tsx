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
import { Plus, Trash2, ShoppingCart, Package, Minus, Edit } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { OrderFormData } from "../types/order-form";
import { toast } from "sonner";
import { AddProductModal } from "./AddProductModal";
import type { IProductVariantForModal } from "@/features/admin/order-details/types/product-variant";
import { getEffectivePrice } from "@/features/admin/order-details/types/product-variant";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getFullUrl } from "@/lib/uploadToCloud";
import { useCan } from "@/hook/useCan";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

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
  // Row "edit" mode shows price / quantity / discount inputs; price and
  // discount each need their own permission (the API enforces both too).
  const can = useCan();
  const canChangePrice = can(PERMISSIONS.ORDER.CUSTOMER_PRODUCT_PRICE);
  const canGiveDiscount = can(PERMISSIONS.ORDER.DISCOUNT_OPTION);
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [editingProduct, setEditingProduct] = useState<string | null>(null);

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
          // Calculate total before discount
          const totalBeforeDiscount = product.unitPrice * product.quantity;

          // Apply discount (always as amount, like OrderProductsTable)
          const discount = product.discount || 0;
          const subtotal = totalBeforeDiscount - discount;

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
    (variant: IProductVariantForModal, quantity: number) => {
      try {
        const price = getEffectivePrice(variant);
        append({
          productId: variant.product_id,
          variantId: variant._id,
          name: variant.product?.title || "Unknown Product",
          image:
            variant.product?.images?.[0] ||
            variant.image_url?.[0] ||
            "/productPlaceholder.png",
          variation: variant.variant_type === "variant" ? "Variant" : "Simple",
          sku: variant.SKU,
          quantity: quantity,
          unitPrice: price,
          discount: 0,
          subtotal: price * quantity,
          attributes: variant.attributes || [],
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

  useEffect(() => {
    calculateTotals();
  }, [calculateTotals]);

  return (
    <div className="space-y-6">
      {/* Products Table */}
      <Card className="gradient-card shadow-card border-2 gap-0 border-dashed border-primary/30  pb-0">
        <CardHeader className="border-b border-border/50  gap-0 ">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center  text-xl">
              📦 Listed Products
            </CardTitle>
            <div className="flex items-center gap-3">
              {fields.length > 0 && (
                <Badge
                  variant="secondary"
                  className="px-4 py-2 text-sm font-semibold bg-gradient-to-r from-primary to-primary text-white"
                >
                  {fields.length} {fields.length === 1 ? "item" : "items"}
                </Badge>
              )}
              <Button
                type="button"
                variant="default"
                className="flex items-center gap-2"
                onClick={() => setShowProductSearch(true)}
              >
                <Plus className="h-4 w-4" />
                Add Product
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Image</TableHead>
                  <TableHead>Product Name</TableHead>
                  <TableHead>Variant</TableHead>
                  <TableHead>Attributes</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-center">Quantity</TableHead>
                  <TableHead className="text-right">Discount</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fields.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-16">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <div className="p-3 rounded-full text-4xl ">📦</div>
                        <div className="space-y-2">
                          <h3 className="text-xl text-gray-800 font-semibold">
                            No products added yet
                          </h3>
                          <p className="text-muted-foreground max-w-md">
                            Click the "Add Product" button to start adding
                            products to this order.
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  fields.map((field, index) => (
                    <TableRow
                      key={field.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <TableCell>
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-gray-200">
                          <Image
                            src={
                              getFullUrl(field.image!) ||
                              "/productPlaceholder.png"
                            }
                            alt={field.name || "Product"}
                            fill
                            className="object-cover"
                            sizes="48px"
                          />
                        </div>
                      </TableCell>

                      <TableCell className="font-medium">
                        <div className="max-w-xs">
                          <p className="font-medium text-gray-900 truncate">
                            {field.name}
                          </p>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge variant="secondary" className="text-xs">
                          {field.variation || "Simple"}
                        </Badge>
                      </TableCell>

                      <TableCell className="max-w-[150px] break-words whitespace-normal">
                        {(field as any).attributes &&
                        (field as any).attributes.length > 0 ? (
                          <div className="flex flex-col gap-1">
                            {(field as any).attributes.map(
                              (attr: any, attrIndex: number) => (
                                <div
                                  key={attrIndex}
                                  className="text-xs text-gray-600 break-words"
                                >
                                  {/* <span className="font-medium">
                                  {attr.attribute_name}:
                                </span>{" "} */}
                                  <span>{attr.item_name}</span>
                                </div>
                              )
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                          {field.sku.length > 10
                            ? field.sku.substring(0, 10) + "..."
                            : field.sku}
                        </code>
                      </TableCell>

                      <TableCell className="text-right">
                        {editingProduct === field.id && canChangePrice ? (
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            className="w-24 text-right"
                            {...register(`products.${index}.unitPrice`, {
                              valueAsNumber: true,
                              onChange: () => updateSubtotal(index),
                            })}
                          />
                        ) : (
                          <span className="font-medium">
                            ৳
                            {watchedProducts[index]?.unitPrice?.toFixed(2) ||
                              "0.00"}
                          </span>
                        )}
                        {errors.products?.[index]?.unitPrice && (
                          <p className="text-destructive text-xs mt-1">
                            {errors.products[index]?.unitPrice?.message}
                          </p>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                              const currentQty =
                                watchedProducts[index]?.quantity || 1;
                              if (currentQty > 1) {
                                setValue(
                                  `products.${index}.quantity`,
                                  currentQty - 1
                                );
                                updateSubtotal(index);
                              }
                            }}
                            disabled={
                              (watchedProducts[index]?.quantity || 1) <= 1
                            }
                          >
                            <Minus className="h-3 w-3" />
                          </Button>

                          {editingProduct === field.id ? (
                            <Input
                              type="number"
                              min="1"
                              className="w-16 text-center"
                              {...register(`products.${index}.quantity`, {
                                valueAsNumber: true,
                                onChange: () => updateSubtotal(index),
                              })}
                            />
                          ) : (
                            <span className="w-12 text-center font-medium">
                              {watchedProducts[index]?.quantity || 1}
                            </span>
                          )}

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                              const currentQty =
                                watchedProducts[index]?.quantity || 1;
                              setValue(
                                `products.${index}.quantity`,
                                currentQty + 1
                              );
                              updateSubtotal(index);
                            }}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        {errors.products?.[index]?.quantity && (
                          <p className="text-destructive text-xs mt-1 text-center">
                            {errors.products[index]?.quantity?.message}
                          </p>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        {editingProduct === field.id && canGiveDiscount ? (
                          <div className="space-y-1">
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              className="w-20 text-right"
                              {...register(`products.${index}.discount`, {
                                valueAsNumber: true,
                                onChange: () => updateSubtotal(index),
                              })}
                            />
                            <p className="text-xs text-gray-500">
                              {(() => {
                                const product = watchedProducts[index];
                                if (!product) return "0.0%";
                                const subtotal =
                                  (product.unitPrice || 0) *
                                  (product.quantity || 0);
                                const discountPercentage =
                                  subtotal > 0
                                    ? ((product.discount || 0) / subtotal) * 100
                                    : 0;
                                return `${discountPercentage.toFixed(1)}%`;
                              })()}
                            </p>
                          </div>
                        ) : (
                          <div>
                            <span className="font-medium text-red-600">
                              -
                              {watchedProducts[index]?.discount
                                ? `৳${watchedProducts[index].discount.toFixed(
                                    2
                                  )}`
                                : "৳0.00"}
                            </span>
                            {(watchedProducts[index]?.discount || 0) > 0 &&
                              (() => {
                                const product = watchedProducts[index];
                                if (!product) return null;
                                const subtotal =
                                  (product.unitPrice || 0) *
                                  (product.quantity || 0);
                                const discountPercentage =
                                  subtotal > 0
                                    ? ((product.discount || 0) / subtotal) * 100
                                    : 0;
                                return (
                                  <p className="text-xs text-gray-500">
                                    {discountPercentage.toFixed(1)}%
                                  </p>
                                );
                              })()}
                          </div>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        <span className="font-semibold text-gray-900">
                          ৳
                          {watchedProducts[index]?.subtotal?.toFixed(2) ||
                            "0.00"}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                              setEditingProduct(
                                editingProduct === field.id ? null : field.id
                              );
                            }}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => {
                              remove(index);
                              calculateTotals();
                            }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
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

      {/* Add Product Modal */}
      <AddProductModal
        isOpen={showProductSearch}
        onClose={() => setShowProductSearch(false)}
        onAddProduct={handleProductSelect}
      />
    </div>
  );
}
