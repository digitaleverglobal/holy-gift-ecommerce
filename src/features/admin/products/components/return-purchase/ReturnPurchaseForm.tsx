"use client";
import { Button } from "@/components/ui/button";
import { PlusIcon, Trash2Icon } from "lucide-react";
import React, { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ProductVariant } from "../../types/products.types";
import {
  SelectComboWithSearch,
  SelectComboWithSearchOption,
} from "@/features/admin/order-management/orders/components/SelectWithSearch";
import { ISupplier } from "@/features/admin/supplier/types/supplier.types";
import Image from "next/image";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { getFullUrl } from "@/lib/uploadToCloud";

// Zod Schema Definition
const returnPurchaseSchema = z
  .object({
    type: z.enum(["return-to-supplier", "damage", "exchange"]).optional(),
    supplier_id: z.string().optional(),
    date: z.string(),
    invoice_no: z.string().optional(),
    return_total: z.number().min(0),
    suppliers_returnable_amount: z.number().min(0).optional(),
    supplier_due_now: z.number().optional(),
    supplier_total_due: z.number().optional(),
    supplier_returned_amount: z.number().min(0).optional(),
    note: z.string().optional(),
    status: z.enum(["pending", "completed"]),
    items: z
      .array(
        z.object({
          id: z.string(),
          variantId: z.string(),
          productId: z.string(),
          title: z.string(),
          productTitle: z.string(),
          image: z.string(),
          regular_price: z.number().min(0),
          return_unit: z.number().min(1),
          subtotal: z.number().min(0),
          SKU: z.string(),
        })
      )
      .min(1, "Please select at least one product variant"),
  })
  .superRefine((data, ctx) => {
    if (!data.type) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select a return type",
        path: ["type"],
      });
    }

    // Validation for return-to-supplier type
    if (data.type === "return-to-supplier" && !data.supplier_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Supplier is required for return to supplier",
        path: ["supplier_id"],
      });
    }

    // Validation for exchange type
    if (data.type === "exchange" && !data.supplier_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Supplier is required for exchange",
        path: ["supplier_id"],
      });
    }

    // Validation for supplier returned amount
    if (
      data.type === "return-to-supplier" &&
      data.supplier_returned_amount !== undefined &&
      data.supplier_returned_amount < 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Supplier returned amount must be at least 0",
        path: ["supplier_returned_amount"],
      });
    }
  });

type ReturnPurchaseFormData = z.infer<typeof returnPurchaseSchema>;

interface SelectedProductVariant {
  id: string;
  variantId: string;
  productId: string;
  title: string;
  productTitle: string;
  image: string;
  regular_price: number;
  return_unit: number;
  subtotal: number;
  SKU: string;
}

// Helper functions
const safeIdToString = (id: any): string => {
  if (!id) return "";
  if (typeof id === "string") return id;
  if (typeof id === "object" && id.toString) return id.toString();
  return String(id);
};

const formatMoney = (amount: number): string => {
  return amount.toFixed(2);
};

const calculateSubtotal = (price: number, quantity: number): number => {
  return parseFloat((price * quantity).toFixed(2));
};

// Error Display Component
const ErrorMessage = ({ message }: { message: string }) => (
  <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
    <span className="w-1 h-1 bg-red-600 rounded-full flex-shrink-0"></span>
    {message}
  </p>
);

// API Error Handler
const handleApiError = (error: any, defaultMessage: string) => {
  console.error("Return Purchase Form API Error:", error);

  if (error?.message) {
    toast.error(error.message);
  } else if (error?.response?.data?.error) {
    toast.error(error.response.data.error);
  } else if (error?.response?.data?.message) {
    toast.error(error.response.data.message);
  } else {
    toast.error(defaultMessage);
  }
};

// API Success Handler
const handleApiSuccess = (message: string, router: any) => {
  toast.success(message);
  router.refresh();
};

// Form Content Component
const ReturnPurchaseFormContent = ({
  productVariants,
  suppliers,
  control,
  watch,
  setValue,
  errors,
  isLoading = false,
}: {
  productVariants: ProductVariant[];
  suppliers: ISupplier[];
  control: any;
  watch: any;
  setValue: any;
  errors: any;
  isLoading?: boolean;
}) => {
  const formType = watch("type");
  const supplierId = watch("supplier_id");
  const selectedItems = watch("items") || [];
  const supplierReturnedAmountRaw = watch("supplier_returned_amount");
  const supplierReturnedAmount = supplierReturnedAmountRaw || 0;

  // Convert product variants to options
  const productVariantOptions: SelectComboWithSearchOption[] =
    productVariants.map((variant) => {
      const product = variant.product_id as any;
      const productTitle = product?.title || "Unknown Product";
      const variantTitle = `${productTitle}`;
      const isActive = product?.status === "active";

      // Get variant image
      const variantImage =
        variant.image_url?.[0] ||
        product?.images?.[0] ||
        "/placeholder-image.png";

      // Get variant attributes if populated
      const attributes: string[] = [];
      const variantWithAttrs = variant as ProductVariant & {
        attributes?: Array<{
          attribute_id: { attribute_name: string };
          attribute_item_id: { item_name: string };
        }>;
      };

      if (
        variantWithAttrs.attributes &&
        Array.isArray(variantWithAttrs.attributes)
      ) {
        variantWithAttrs.attributes.forEach((attr) => {
          if (
            attr.attribute_id?.attribute_name &&
            attr.attribute_item_id?.item_name
          ) {
            attributes.push(
              `${attr.attribute_id.attribute_name}: ${attr.attribute_item_id.item_name}`
            );
          }
        });
      }

      return {
        value: variant._id.toString(),
        label: variantTitle,
        sku: variant.SKU,
        disabled: !isActive || isLoading,
        image: variantImage,
        attributes: attributes,
      };
    });

  const handleProductVariantSelect = (variantId: string) => {
    if (!variantId || isLoading) return;

    const variant = productVariants.find((v) => v._id.toString() === variantId);
    if (!variant) return;

    const product = variant.product_id as any;
    if (!product) return;

    const existingIndex = selectedItems.findIndex(
      (item: SelectedProductVariant) => item.variantId === variantId
    );

    if (existingIndex !== -1) {
      // Increase quantity
      const updatedItems = [...selectedItems];
      const item = updatedItems[existingIndex];
      const newQuantity = item.return_unit + 1;
      const newSubtotal =
        formType === "damage"
          ? 0
          : calculateSubtotal(item.regular_price, newQuantity);

      updatedItems[existingIndex] = {
        ...item,
        return_unit: newQuantity,
        subtotal: newSubtotal,
      };
      setValue("items", updatedItems);
    } else {
      // Add new item
      const newItem: SelectedProductVariant = {
        id: variant._id.toString(),
        variantId: variant._id.toString(),
        productId: product._id.toString(),
        title: `${product.title} - ${variant.SKU}`,
        productTitle: product.title,
        image:
          variant.image_url?.[0] ||
          product.images?.[0] ||
          "/placeholder-image.png",
        regular_price: formType === "damage" ? 0 : variant.regular_price,
        return_unit: 1,
        subtotal: formType === "damage" ? 0 : variant.regular_price,
        SKU: variant.SKU,
      };
      setValue("items", [...selectedItems, newItem]);
    }
  };

  const handleQuantityChange = (variantId: string, quantity: number) => {
    if (quantity < 1 || isLoading) return;

    const updatedItems = selectedItems.map((item: SelectedProductVariant) => {
      if (item.variantId === variantId) {
        const newSubtotal =
          formType === "damage"
            ? 0
            : calculateSubtotal(item.regular_price, quantity);
        return {
          ...item,
          return_unit: quantity,
          subtotal: newSubtotal,
        };
      }
      return item;
    });

    setValue("items", updatedItems);
  };

  const handlePriceChange = (variantId: string, price: number) => {
    if (price < 0 || formType === "damage" || isLoading) return;

    const updatedItems = selectedItems.map((item: SelectedProductVariant) => {
      if (item.variantId === variantId) {
        const newSubtotal = calculateSubtotal(price, item.return_unit);
        return {
          ...item,
          regular_price: price,
          subtotal: newSubtotal,
        };
      }
      return item;
    });

    setValue("items", updatedItems);
  };

  const handleRemoveItem = (variantId: string) => {
    if (isLoading) return;

    const updatedItems = selectedItems.filter(
      (item: SelectedProductVariant) => item.variantId !== variantId
    );
    setValue("items", updatedItems);
  };

  // Calculate return total
  const returnTotal = useMemo(() => {
    if (formType === "damage") return 0;
    const total = selectedItems.reduce(
      (acc: number, item: SelectedProductVariant) => acc + item.subtotal,
      0
    );
    return parseFloat(total.toFixed(2));
  }, [selectedItems, formType]);

  // Get selected supplier
  const selectedSupplier = useMemo(() => {
    if (!supplierId) return null;
    return suppliers.find((s) => safeIdToString(s._id) === supplierId);
  }, [supplierId, suppliers]);

  // Update return total
  useEffect(() => {
    setValue("return_total", returnTotal);
  }, [returnTotal, setValue]);

  // Calculate supplier amounts
  useEffect(() => {
    if (formType === "return-to-supplier" && selectedSupplier) {
      const suppliersReturnableAmount = returnTotal;
      const supplierTotalDue = selectedSupplier.previous_due || 0;
      const supplierDueNow = parseFloat(
        (supplierTotalDue - returnTotal).toFixed(2)
      );

      setValue("suppliers_returnable_amount", suppliersReturnableAmount);
      setValue("supplier_total_due", supplierTotalDue);
      setValue("supplier_due_now", supplierDueNow);

      // Set default supplier returned amount if not set
      if (supplierReturnedAmountRaw == null) {
        setValue("supplier_returned_amount", returnTotal);
      }
    }
  }, [
    formType,
    selectedSupplier,
    returnTotal,
    supplierReturnedAmountRaw,
    setValue,
  ]);

  // Reset prices for damage type
  useEffect(() => {
    if (formType === "damage") {
      const updatedItems = selectedItems.map(
        (item: SelectedProductVariant) => ({
          ...item,
          regular_price: 0,
          subtotal: 0,
        })
      );
      setValue("items", updatedItems);
    }
  }, [formType]);

  const returnedAmountDifference = useMemo(() => {
    return supplierReturnedAmount - returnTotal;
  }, [supplierReturnedAmount, returnTotal]);
  console.log("jjjj", selectedItems);
  return (
    <div className="grid gap-6 py-4">
      {/* Product Variant Selection */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Select Product Variant *</label>
        <SelectComboWithSearch
          options={productVariantOptions}
          placeholder="Search and select product variants..."
          noResultsText="No product variants found."
          value=""
          onChange={handleProductVariantSelect}
          className="w-full"
          commandItemClassName="w-100 sm:w-140 md:w-150"
          disabled={isLoading}
        />
        {errors.items && <ErrorMessage message={errors.items.message} />}
      </div>

      {/* Selected Product Variants List */}
      {selectedItems.length > 0 && (
        <div className="space-y-3">
          <label className="text-sm font-medium">
            Selected Product Variants
          </label>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {selectedItems.map((variant: SelectedProductVariant) => (
              <div
                key={variant.variantId}
                className="flex items-center gap-3 p-3 border rounded-lg bg-gray-50"
              >
                <div className="flex-shrink-0 w-12 h-12 relative">
                  <Image
                    src={getFullUrl(variant.image) || "/placeholder-image.png"}
                    alt={variant.title}
                    fill
                    className="object-cover rounded"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "/placeholder-image.png";
                    }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium truncate">
                    {variant.productTitle}
                  </h4>
                  <p className="text-xs text-gray-500">SKU: {variant.SKU}</p>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {formType !== "damage" && (
                      <div>
                        <label className="text-xs text-gray-500">
                          Price ($)
                        </label>
                        <input
                          type="number"
                          value={variant.regular_price}
                          onChange={(e) =>
                            handlePriceChange(
                              variant.variantId,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full p-1 text-xs border rounded disabled:opacity-50 disabled:cursor-not-allowed"
                          min="0"
                          step="0.01"
                          disabled={isLoading}
                        />
                      </div>
                    )}

                    <div className={formType === "damage" ? "col-span-2" : ""}>
                      <label className="text-xs text-gray-500">Qty</label>
                      <input
                        type="number"
                        value={variant.return_unit}
                        onChange={(e) =>
                          handleQuantityChange(
                            variant.variantId,
                            parseInt(e.target.value) || 1
                          )
                        }
                        className="w-full p-1 text-xs border rounded disabled:opacity-50 disabled:cursor-not-allowed"
                        min="1"
                        disabled={isLoading}
                      />
                    </div>

                    {formType !== "damage" && (
                      <div>
                        <label className="text-xs text-gray-500">
                          Subtotal (৳)
                        </label>
                        <input
                          type="number"
                          value={formatMoney(variant.subtotal)}
                          readOnly
                          className="w-full p-1 text-xs border rounded bg-gray-100"
                        />
                      </div>
                    )}
                  </div>

                  {formType === "damage" && (
                    <div className="mt-2 p-1 bg-red-50 border border-red-200 rounded text-xs text-red-700 text-center">
                      Damage Return - No Financial Value
                    </div>
                  )}
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveItem(variant.variantId)}
                  className="flex-shrink-0 text-red-500 hover:text-red-700 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isLoading}
                >
                  <Trash2Icon className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          {formType !== "damage" ? (
            <div className="flex justify-end pt-2 border-t">
              <div className="text-sm font-medium">
                Total Return Amount: ৳{formatMoney(returnTotal)}
              </div>
            </div>
          ) : (
            <div className="flex justify-end pt-2 border-t">
              <div className="text-sm font-medium text-red-600">
                Damage Return - Total Value: $0.00
              </div>
            </div>
          )}
        </div>
      )}

      {/* Return Type Selection */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Return Type *</label>
        <Controller
          name="type"
          control={control}
          render={({ field }) => (
            <div>
              <select
                {...field}
                className={`w-full p-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed ${
                  errors.type ? "border-red-500" : ""
                }`}
                required
                disabled={isLoading}
              >
                <option value="">Select return type</option>
                <option value="return-to-supplier">Return to Supplier</option>
                <option value="damage">Damage</option>
                <option value="exchange">Exchange</option>
              </select>
              {errors.type && <ErrorMessage message={errors.type.message} />}
            </div>
          )}
        />
      </div>

      {/* Dynamic Fields Based on Return Type */}
      {formType && (
        <div className="space-y-4 p-4 border rounded-lg bg-gray-50">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Date</label>
              <Controller
                name="date"
                control={control}
                render={({ field }) => (
                  <input
                    {...field}
                    type="date"
                    readOnly
                    className="w-full p-2 border rounded-md bg-gray-100"
                  />
                )}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Invoice/Chalan No</label>
              <Controller
                name="invoice_no"
                control={control}
                render={({ field }) => (
                  <input
                    {...field}
                    type="text"
                    placeholder="Optional"
                    className="w-full p-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={isLoading}
                  />
                )}
              />
            </div>
          </div>

          {/* Exchange Specific Fields */}
          {formType === "exchange" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Status *</label>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <div>
                      <select
                        {...field}
                        className="w-full p-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                        required
                        disabled={isLoading}
                      >
                        <option value="pending">Pending</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  )}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Supplier *</label>
                <Controller
                  name="supplier_id"
                  control={control}
                  render={({ field }) => (
                    <div>
                      <SelectComboWithSearch
                        options={suppliers.map((supplier) => ({
                          value: safeIdToString(supplier._id),
                          label: supplier.name,
                        }))}
                        placeholder="Select supplier..."
                        noResultsText="No supplier found."
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={isLoading}
                        error={!!errors.supplier_id}
                        required
                      />
                      {errors.supplier_id && (
                        <ErrorMessage message={errors.supplier_id.message} />
                      )}
                    </div>
                  )}
                />
              </div>
            </div>
          )}

          {/* Return to Supplier Specific Fields */}
          {formType === "return-to-supplier" && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">Supplier *</label>
                <Controller
                  name="supplier_id"
                  control={control}
                  render={({ field }) => (
                    <div>
                      <SelectComboWithSearch
                        options={suppliers.map((supplier) => ({
                          value: safeIdToString(supplier._id),
                          label: `${supplier.name}${
                            supplier.previous_due
                              ? ` (Due: ${formatMoney(supplier.previous_due)}৳)`
                              : ""
                          }`,
                        }))}
                        placeholder="Select supplier..."
                        noResultsText="No supplier found."
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={isLoading}
                        error={!!errors.supplier_id}
                        required
                      />
                      {errors.supplier_id && (
                        <ErrorMessage message={errors.supplier_id.message} />
                      )}
                    </div>
                  )}
                />
              </div>

              {supplierId && selectedSupplier && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">
                        Return Total (৳)
                      </label>
                      <input
                        type="number"
                        value={formatMoney(returnTotal)}
                        readOnly
                        className="w-full p-2 border rounded-md bg-gray-100"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">
                        Suppliers Returnable Amount (৳)
                      </label>
                      <Controller
                        name="suppliers_returnable_amount"
                        control={control}
                        render={({ field }) => (
                          <input
                            {...field}
                            type="number"
                            value={formatMoney(field.value)}
                            readOnly
                            className="w-full p-2 border rounded-md bg-gray-100"
                          />
                        )}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">
                        Supplier Due Now (৳)
                      </label>
                      <Controller
                        name="supplier_due_now"
                        control={control}
                        render={({ field }) => (
                          <div>
                            <input
                              {...field}
                              type="number"
                              value={formatMoney(field.value)}
                              readOnly
                              className="w-full p-2 border rounded-md bg-gray-100"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              {field.value >= 0
                                ? "Supplier owes you"
                                : "You owe supplier"}{" "}
                              ৳{formatMoney(Math.abs(field.value))}
                            </p>
                          </div>
                        )}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">
                        Supplier Total Due (৳)
                      </label>
                      <Controller
                        name="supplier_total_due"
                        control={control}
                        render={({ field }) => (
                          <input
                            {...field}
                            type="number"
                            value={formatMoney(field.value)}
                            readOnly
                            className="w-full p-2 border rounded-md bg-gray-100"
                          />
                        )}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium">
                      Supplier Returned Amount ($) *
                    </label>
                    <Controller
                      name="supplier_returned_amount"
                      control={control}
                      render={({ field }) => (
                        <div>
                          <input
                            {...field}
                            type="number"
                            onChange={(e) =>
                              field.onChange(parseFloat(e.target.value) || 0)
                            }
                            className={`w-full p-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed ${
                              errors.supplier_returned_amount
                                ? "border-red-500"
                                : ""
                            }`}
                            min="0"
                            step="0.01"
                            required
                            disabled={isLoading}
                          />
                          <div className="flex justify-between text-xs text-gray-500 mt-1">
                            <span>Minimum: $0.00</span>
                            <span
                              className={
                                returnedAmountDifference !== 0
                                  ? "font-medium"
                                  : ""
                              }
                            >
                              {returnedAmountDifference > 0 ? (
                                <span className="text-orange-600">
                                  Over by: ৳
                                  {formatMoney(returnedAmountDifference)}
                                </span>
                              ) : returnedAmountDifference < 0 ? (
                                <span className="text-blue-600">
                                  Under by: ৳
                                  {formatMoney(
                                    Math.abs(returnedAmountDifference)
                                  )}
                                </span>
                              ) : (
                                <span className="text-green-600">
                                  Exact amount
                                </span>
                              )}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            You can enter any amount ≥ $0.00. This can be more
                            or less than the return total.
                          </p>
                          {errors.supplier_returned_amount && (
                            <ErrorMessage
                              message={errors.supplier_returned_amount.message}
                            />
                          )}
                        </div>
                      )}
                    />
                  </div>

                  <div className="p-3 bg-blue-50 rounded-md border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-900 mb-2">
                      Financial Summary
                    </h4>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span>Previous Supplier Due:</span>
                        <span>
                          {formatMoney(selectedSupplier.previous_due || 0)}৳
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Product Return Value:</span>
                        <span>-{formatMoney(returnTotal)}৳</span>
                      </div>
                      <div className="flex justify-between border-t pt-1">
                        <span>New Supplier Due:</span>
                        <span className="font-medium">
                          {formatMoney(watch("supplier_due_now"))}৳
                        </span>
                      </div>
                      <div className="flex justify-between border-t pt-1">
                        <span>Amount Actually Returning:</span>
                        <span className="font-medium">
                          {formatMoney(supplierReturnedAmount)}৳
                        </span>
                      </div>
                      {returnedAmountDifference !== 0 && (
                        <div className="flex justify-between">
                          <span>Difference:</span>
                          <span
                            className={
                              returnedAmountDifference > 0
                                ? "text-orange-600 font-medium"
                                : "text-blue-600 font-medium"
                            }
                          >
                            {returnedAmountDifference > 0 ? "+" : ""}
                            {formatMoney(returnedAmountDifference)}৳
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* Damage Type */}
          {formType === "damage" && (
            <div className="text-center py-4 border border-red-200 bg-red-50 rounded-md">
              <p className="text-red-700 font-medium">Damage Return</p>
              <p className="text-red-600 text-sm mt-1">
                No financial calculations required for damage returns. Products
                are marked as damaged with zero value.
              </p>
            </div>
          )}

          {/* Note Field */}
          <div>
            <label className="text-sm font-medium">Note</label>
            <Controller
              name="note"
              control={control}
              render={({ field }) => (
                <textarea
                  {...field}
                  placeholder="Optional notes..."
                  rows={3}
                  className="w-full p-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isLoading}
                />
              )}
            />
          </div>
        </div>
      )}
    </div>
  );
};

// Main Component
const ReturnPurchaseForm = ({
  productVariants,
  suppliers,
}: {
  productVariants: ProductVariant[];
  suppliers: ISupplier[];
}) => {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ReturnPurchaseFormData>({
    resolver: zodResolver(returnPurchaseSchema),
    defaultValues: {
      type: undefined,
      supplier_id: "",
      date: new Date().toISOString().split("T")[0],
      invoice_no: "",
      return_total: 0,
      suppliers_returnable_amount: 0,
      supplier_due_now: 0,
      supplier_total_due: 0,
      supplier_returned_amount: 0,
      note: "",
      status: "pending",
      items: [],
    },
  });

  const onSubmit = async (data: ReturnPurchaseFormData) => {
    try {
      setIsLoading(true);

      // Validate form data
      if (!data.type) {
        toast.error("Please select a return type");
        return;
      }

      if (data.items.length === 0) {
        toast.error("Please select at least one product variant");
        return;
      }

      // Additional validation for specific types
      if (
        (data.type === "return-to-supplier" || data.type === "exchange") &&
        !data.supplier_id
      ) {
        toast.error(`Supplier is required for ${data.type}`);
        return;
      }

      // Prepare request data
      const submissionData = {
        type: data.type,
        supplier_id: data.supplier_id || undefined,
        date: data.date,
        invoice_no: data.invoice_no || undefined,
        return_total: data.return_total,
        suppliers_returnable_amount: data.suppliers_returnable_amount,
        supplier_due_now: data.supplier_due_now,
        supplier_total_due: data.supplier_total_due,
        supplier_returned_amount: data.supplier_returned_amount,
        note: data.note || undefined,
        status: data.status,
        items: data.items.map((item) => ({
          variantId: item.variantId,
          productId: item.productId,
          regular_price: item.regular_price,
          return_unit: item.return_unit,
          subtotal: item.subtotal,
        })),
      };

      // Send POST request to API
      const response = await fetch("/api/admin/products/return-purchase/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(submissionData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            errorData?.error?.message ||
            "Failed to create return purchase"
        );
      }

      const result = await response.json();

      // Show success message and refresh
      handleApiSuccess("Return purchase created successfully!", router);
      handleCancel();
    } catch (error: any) {
      handleApiError(
        error,
        "Failed to create return purchase. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    reset({
      type: undefined,
      supplier_id: "",
      date: new Date().toISOString().split("T")[0],
      invoice_no: "",
      return_total: 0,
      suppliers_returnable_amount: 0,
      supplier_due_now: 0,
      supplier_total_due: 0,
      supplier_returned_amount: 0,
      note: "",
      status: "pending",
      items: [],
    });
    setOpen(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (isLoading) return;

    setOpen(open);
    if (!open) {
      handleCancel();
    }
  };

  const selectedItems = watch("items") || [];
  const formType = watch("type");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="gap-2" disabled={isLoading}>
          <PlusIcon className="h-4 w-4" />
          Add Return Purchase
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Return Purchase</DialogTitle>
          <DialogDescription>
            Fill in the details for the return purchase. All fields marked with
            * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <ReturnPurchaseFormContent
            productVariants={productVariants}
            suppliers={suppliers}
            control={control}
            watch={watch}
            setValue={setValue}
            errors={errors}
            isLoading={isLoading}
          />
          <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading || selectedItems.length === 0 || !formType}
            >
              {isLoading ? "Saving..." : "Save Return"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ReturnPurchaseForm;
