"use client";
import { Button } from "@/components/ui/button";
import { PlusIcon, Trash2Icon } from "lucide-react";
import React, { useState, useMemo, useCallback, useEffect } from "react";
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

interface ReturnFormData {
  type: "return-to-supplier" | "damage" | "exchange" | "";
  supplier_id: string;
  date: string;
  invoice_no: string;
  return_total: number;
  suppliers_returnable_amount: number;
  supplier_due_now: number;
  supplier_total_due: number;
  supplier_returned_amount: number;
  note: string;
  status: "pending" | "completed";
}

// Helper function to safely convert ID to string
const safeIdToString = (id: any): string => {
  if (!id) return "";
  if (typeof id === "string") return id;
  if (typeof id === "object" && id.toString) return id.toString();
  return String(id);
};

// Helper function for precise money calculations
const formatMoney = (amount: number): string => {
  return amount.toFixed(2);
};

const calculateSubtotal = (price: number, quantity: number): number => {
  return parseFloat((price * quantity).toFixed(2));
};

// Your form component
const ReturnPurchaseFormContent = ({
  productVariants,
  selectedProductVariants,
  onProductVariantAdd,
  onProductVariantRemove,
  onProductVariantUpdate,
  suppliers,
  formData,
  onFormDataChange,
}: {
  productVariants: ProductVariant[];
  selectedProductVariants: SelectedProductVariant[];
  onProductVariantAdd: (productVariant: SelectedProductVariant) => void;
  onProductVariantRemove: (variantId: string) => void;
  onProductVariantUpdate: (
    variantId: string,
    field: string,
    value: number
  ) => void;
  suppliers: ISupplier[];
  formData: ReturnFormData;
  onFormDataChange: (
    field: keyof ReturnFormData,
    value: string | number
  ) => void;
}) => {
  // Convert product variants to SelectComboWithSearch options
  const productVariantOptions: SelectComboWithSearchOption[] =
    productVariants.map((variant) => {
      const product = variant.product_id as any;
      const productTitle = product?.title || "Unknown Product";
      const variantTitle = `${productTitle} - ${variant.SKU}`;
      const isActive = product?.status === "active";

      return {
        value: variant._id.toString(),
        label: variantTitle,
        sku: variant.SKU,
        disabled: !isActive,
      };
    });

  const handleProductVariantSelect = (variantId: string) => {
    if (!variantId) return;

    const variant = productVariants.find((v) => v._id.toString() === variantId);
    if (!variant) return;

    const product = variant.product_id as any;
    if (!product) return;

    // Check if variant already exists in selected variants
    const existingVariant = selectedProductVariants.find(
      (v) => v.variantId === variantId
    );
    if (existingVariant) {
      // If exists, increase quantity by 1
      onProductVariantUpdate(
        variantId,
        "return_unit",
        existingVariant.return_unit + 1
      );
    } else {
      // If new, add to list
      const newVariant: SelectedProductVariant = {
        id: variant._id.toString(), // For backward compatibility
        variantId: variant._id.toString(),
        productId: product._id.toString(),
        title: `${product.title} - ${variant.SKU}`,
        productTitle: product.title,
        image:
          variant.image_url?.[0] ||
          product.images?.[0] ||
          "/placeholder-image.jpg",
        regular_price: formData.type === "damage" ? 0 : variant.regular_price,
        return_unit: 1,
        subtotal: formData.type === "damage" ? 0 : variant.regular_price,
        SKU: variant.SKU,
      };
      onProductVariantAdd(newVariant);
    }
  };

  const handleQuantityChange = (variantId: string, quantity: number) => {
    if (quantity < 1) return;

    const variant = selectedProductVariants.find(
      (v) => v.variantId === variantId
    );
    if (variant) {
      onProductVariantUpdate(variantId, "return_unit", quantity);
      // For damage type, subtotal is always 0 regardless of quantity
      const subtotal =
        formData.type === "damage"
          ? 0
          : calculateSubtotal(variant.regular_price, quantity);
      onProductVariantUpdate(variantId, "subtotal", subtotal);
    }
  };

  const handlePriceChange = (variantId: string, price: number) => {
    if (price < 0) return;

    const variant = selectedProductVariants.find(
      (v) => v.variantId === variantId
    );
    if (variant && formData.type !== "damage") {
      // Only allow price changes for non-damage returns
      onProductVariantUpdate(variantId, "regular_price", price);
      const subtotal = calculateSubtotal(price, variant.return_unit);
      onProductVariantUpdate(variantId, "subtotal", subtotal);
    }
  };

  // Calculate total return amount - for damage, it's always 0
  const returnTotal = useMemo(() => {
    if (formData.type === "damage") {
      return 0;
    }
    const total = selectedProductVariants.reduce(
      (total, variant) => total + variant.subtotal,
      0
    );
    return parseFloat(total.toFixed(2));
  }, [selectedProductVariants, formData.type]);

  // Get selected supplier
  const selectedSupplier = useMemo(() => {
    if (!formData.supplier_id) return null;
    return suppliers.find(
      (s) => safeIdToString(s._id) === formData.supplier_id
    );
  }, [formData.supplier_id, suppliers]);

  // Calculate supplier amounts
  const supplierAmounts = useMemo(() => {
    if (formData.type === "return-to-supplier" && selectedSupplier) {
      const suppliersReturnableAmount = returnTotal;
      const supplierTotalDue = selectedSupplier.previous_due || 0;
      const supplierDueNow = parseFloat(
        (supplierTotalDue - returnTotal).toFixed(2)
      );

      return {
        suppliersReturnableAmount,
        supplierTotalDue,
        supplierDueNow,
      };
    }
    return null;
  }, [formData.type, selectedSupplier, returnTotal]);

  // Update form data when calculations change
  useEffect(() => {
    if (supplierAmounts) {
      onFormDataChange(
        "suppliers_returnable_amount",
        supplierAmounts.suppliersReturnableAmount
      );
      onFormDataChange("supplier_total_due", supplierAmounts.supplierTotalDue);
      onFormDataChange("supplier_due_now", supplierAmounts.supplierDueNow);

      // Set supplier returned amount to return total by default only if it hasn't been set or is 0
      if (formData.supplier_returned_amount === 0) {
        onFormDataChange("supplier_returned_amount", returnTotal);
      }
    }
  }, [
    supplierAmounts,
    returnTotal,
    formData.supplier_returned_amount,
    onFormDataChange,
  ]);

  // Update return total in parent component
  useEffect(() => {
    if (formData.return_total !== returnTotal) {
      onFormDataChange("return_total", returnTotal);
    }
  }, [returnTotal, formData.return_total, onFormDataChange]);

  // Handle supplier returned amount change with validation
  const handleSupplierReturnedAmountChange = (value: number) => {
    if (value < 0) {
      onFormDataChange("supplier_returned_amount", 0);
      return;
    }

    onFormDataChange("supplier_returned_amount", value);
  };

  // Calculate the difference between returned amount and return total
  const returnedAmountDifference = useMemo(() => {
    return formData.supplier_returned_amount - returnTotal;
  }, [formData.supplier_returned_amount, returnTotal]);

  // Reset variant prices when return type changes to damage
  useEffect(() => {
    if (formData.type === "damage") {
      // Create a copy of selected variants to check if any have non-zero prices
      const hasNonZeroPrices = selectedProductVariants.some(
        (variant) => variant.regular_price !== 0 || variant.subtotal !== 0
      );

      if (hasNonZeroPrices) {
        // Only update if there are non-zero prices
        selectedProductVariants.forEach((variant) => {
          onProductVariantUpdate(variant.variantId, "regular_price", 0);
          onProductVariantUpdate(variant.variantId, "subtotal", 0);
        });
      }
    }
  }, [formData.type]);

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
        />
      </div>

      {/* Selected Product Variants List */}
      {selectedProductVariants.length > 0 && (
        <div className="space-y-3">
          <label className="text-sm font-medium">
            Selected Product Variants
          </label>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {selectedProductVariants.map((variant) => (
              <div
                key={variant.variantId}
                className="flex items-center gap-3 p-3 border rounded-lg bg-gray-50"
              >
                {/* Product Variant Image */}
                <div className="flex-shrink-0 w-12 h-12 relative">
                  <Image
                    src={variant.image}
                    alt={variant.title}
                    fill
                    className="object-cover rounded"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "/placeholder-image.jpg";
                    }}
                  />
                </div>

                {/* Product Variant Details */}
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium truncate">
                    {variant.productTitle}
                  </h4>
                  <p className="text-xs text-gray-500">SKU: {variant.SKU}</p>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {/* Regular Price - Hidden for damage type */}
                    {formData.type !== "damage" && (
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
                          className="w-full p-1 text-xs border rounded"
                          min="0"
                          step="0.01"
                        />
                      </div>
                    )}

                    {/* Return Unit - Always visible */}
                    <div
                      className={formData.type === "damage" ? "col-span-2" : ""}
                    >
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
                        className="w-full p-1 text-xs border rounded"
                        min="1"
                      />
                    </div>

                    {/* Subtotal - Hidden for damage type */}
                    {formData.type !== "damage" && (
                      <div>
                        <label className="text-xs text-gray-500">
                          Subtotal ($)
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

                  {/* Damage type indicator */}
                  {formData.type === "damage" && (
                    <div className="mt-2 p-1 bg-red-50 border border-red-200 rounded text-xs text-red-700 text-center">
                      Damage Return - No Financial Value
                    </div>
                  )}
                </div>

                {/* Delete Button */}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onProductVariantRemove(variant.variantId)}
                  className="flex-shrink-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2Icon className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          {/* Total Display - Hidden for damage type */}
          {formData.type !== "damage" && (
            <div className="flex justify-end pt-2 border-t">
              <div className="text-sm font-medium">
                Total Return Amount: ${formatMoney(returnTotal)}
              </div>
            </div>
          )}

          {/* Damage type total message */}
          {formData.type === "damage" && (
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
        <select
          value={formData.type}
          onChange={(e) => onFormDataChange("type", e.target.value)}
          className="w-full p-2 border rounded-md"
          required
        >
          <option value="">Select return type</option>
          <option value="return-to-supplier">Return to Supplier</option>
          <option value="damage">Damage</option>
          <option value="exchange">Exchange</option>
        </select>
      </div>

      {/* Dynamic Fields Based on Return Type */}
      {formData.type && (
        <div className="space-y-4 p-4 border rounded-lg bg-gray-50">
          {/* Common Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Date</label>
              <input
                type="date"
                value={formData.date}
                readOnly
                className="w-full p-2 border rounded-md bg-gray-100"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Invoice/Chalan No</label>
              <input
                type="text"
                value={formData.invoice_no}
                onChange={(e) => onFormDataChange("invoice_no", e.target.value)}
                placeholder="Optional"
                className="w-full p-2 border rounded-md"
              />
            </div>
          </div>
          {/* Exchange Specific Fields */}
          {formData.type === "exchange" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Status *</label>
                  <select
                    value={formData.status}
                    onChange={(e) => onFormDataChange("status", e.target.value)}
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Supplier *</label>
                  <select
                    value={formData.supplier_id}
                    onChange={(e) =>
                      onFormDataChange("supplier_id", e.target.value)
                    }
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="">Select supplier</option>
                    {suppliers.map((supplier) => (
                      <option
                        key={safeIdToString(supplier._id)}
                        value={safeIdToString(supplier._id)}
                      >
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}
          {/* Return to Supplier Specific Fields */}
          {formData.type === "return-to-supplier" && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">Supplier *</label>
                <select
                  value={formData.supplier_id}
                  onChange={(e) =>
                    onFormDataChange("supplier_id", e.target.value)
                  }
                  className="w-full p-2 border rounded-md"
                  required
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((supplier) => (
                    <option
                      key={safeIdToString(supplier._id)}
                      value={safeIdToString(supplier._id)}
                    >
                      {supplier.name}{" "}
                      {supplier.previous_due
                        ? `(Due: $${formatMoney(supplier.previous_due)})`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              {formData.supplier_id && selectedSupplier && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">
                        Return Total ($)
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
                        Suppliers Returnable Amount ($)
                      </label>
                      <input
                        type="number"
                        value={formatMoney(
                          formData.suppliers_returnable_amount
                        )}
                        readOnly
                        className="w-full p-2 border rounded-md bg-gray-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">
                        Supplier Due Now ($)
                      </label>
                      <input
                        type="number"
                        value={formatMoney(formData.supplier_due_now)}
                        readOnly
                        className="w-full p-2 border rounded-md bg-gray-100"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {formData.supplier_due_now >= 0
                          ? "Supplier owes you"
                          : "You owe supplier"}{" "}
                        ${formatMoney(Math.abs(formData.supplier_due_now))}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">
                        Supplier Total Due ($)
                      </label>
                      <input
                        type="number"
                        value={formatMoney(formData.supplier_total_due)}
                        readOnly
                        className="w-full p-2 border rounded-md bg-gray-100"
                      />
                    </div>
                  </div>

                  {/* Supplier Returned Amount Input */}
                  <div>
                    <label className="text-sm font-medium">
                      Supplier Returned Amount ($) *
                    </label>
                    <input
                      type="number"
                      value={formData.supplier_returned_amount}
                      onChange={(e) =>
                        handleSupplierReturnedAmountChange(
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full p-2 border rounded-md"
                      min="0"
                      step="0.01"
                      required
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>Minimum: $0.00</span>
                      <span
                        className={
                          returnedAmountDifference !== 0 ? "font-medium" : ""
                        }
                      >
                        {returnedAmountDifference > 0 ? (
                          <span className="text-orange-600">
                            Over by: ${formatMoney(returnedAmountDifference)}
                          </span>
                        ) : returnedAmountDifference < 0 ? (
                          <span className="text-blue-600">
                            Under by: $
                            {formatMoney(Math.abs(returnedAmountDifference))}
                          </span>
                        ) : (
                          <span className="text-green-600">Exact amount</span>
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      You can enter any amount ≥ $0.00. This can be more or less
                      than the return total.
                    </p>
                  </div>

                  {/* Summary */}
                  <div className="p-3 bg-blue-50 rounded-md border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-900 mb-2">
                      Financial Summary
                    </h4>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span>Previous Supplier Due:</span>
                        <span>
                          ${formatMoney(selectedSupplier.previous_due || 0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Product Return Value:</span>
                        <span>-${formatMoney(returnTotal)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-1">
                        <span>New Supplier Due:</span>
                        <span className="font-medium">
                          ${formatMoney(formData.supplier_due_now)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t pt-1">
                        <span>Amount Actually Returning:</span>
                        <span className="font-medium">
                          ${formatMoney(formData.supplier_returned_amount)}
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
                            {returnedAmountDifference > 0 ? "+" : ""}$
                            {formatMoney(returnedAmountDifference)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* Exchange Specific Fields */}
          {formData.type === "exchange" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Status *</label>
                  <select
                    value={formData.status}
                    onChange={(e) => onFormDataChange("status", e.target.value)}
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Supplier *</label>
                  <select
                    value={formData.supplier_id}
                    onChange={(e) =>
                      onFormDataChange("supplier_id", e.target.value)
                    }
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="">Select supplier</option>
                    {suppliers.map((supplier) => (
                      <option
                        key={safeIdToString(supplier._id)}
                        value={safeIdToString(supplier._id)}
                      >
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Damage Type - Simple message */}
          {formData.type === "damage" && (
            <div className="text-center py-4 border border-red-200 bg-red-50 rounded-md">
              <p className="text-red-700 font-medium">Damage Return</p>
              <p className="text-red-600 text-sm mt-1">
                No financial calculations required for damage returns. Products
                are marked as damaged with zero value.
              </p>
            </div>
          )}

          {/* Common Note Field */}
          <div>
            <label className="text-sm font-medium">Note</label>
            <textarea
              value={formData.note}
              onChange={(e) => onFormDataChange("note", e.target.value)}
              placeholder="Optional notes..."
              rows={3}
              className="w-full p-2 border rounded-md"
            />
          </div>
        </div>
      )}
    </div>
  );
};

// Main component with dialog
// Main component with dialog
const ReturnPurchaseForm = ({
  productVariants,
  suppliers,
}: {
  productVariants: ProductVariant[];
  suppliers: ISupplier[];
}) => {
  const [open, setOpen] = useState(false);
  const [selectedProductVariants, setSelectedProductVariants] = useState<
    SelectedProductVariant[]
  >([]);
  const [formData, setFormData] = useState<ReturnFormData>({
    type: "",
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
  });

  // Calculate return total in the main component
  const returnTotal = useMemo(() => {
    if (formData.type === "damage") {
      return 0;
    }
    const total = selectedProductVariants.reduce(
      (total, variant) => total + variant.subtotal,
      0
    );
    return parseFloat(total.toFixed(2));
  }, [selectedProductVariants, formData.type]);

  const handleProductVariantAdd = (productVariant: SelectedProductVariant) => {
    setSelectedProductVariants((prev) => [...prev, productVariant]);
  };

  const handleProductVariantRemove = (variantId: string) => {
    setSelectedProductVariants((prev) =>
      prev.filter((v) => v.variantId !== variantId)
    );
  };

  const handleProductVariantUpdate = useCallback(
    (variantId: string, field: string, value: number) => {
      setSelectedProductVariants((prev) =>
        prev.map((variant) =>
          variant.variantId === variantId
            ? { ...variant, [field]: value }
            : variant
        )
      );
    },
    []
  );

  const handleFormDataChange = useCallback(
    (field: keyof ReturnFormData, value: string | number) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // Validation
      if (selectedProductVariants.length === 0) {
        alert("Please select at least one product variant");
        return;
      }

      if (!formData.type) {
        alert("Please select a return type");
        return;
      }

      // Additional validation for specific types
      if (formData.type === "return-to-supplier") {
        if (!formData.supplier_id) {
          alert("Please select a supplier for return to supplier");
          return;
        }
        if (
          formData.supplier_returned_amount === undefined ||
          formData.supplier_returned_amount < 0
        ) {
          alert("Please enter a valid supplier returned amount");
          return;
        }
      }

      if (formData.type === "exchange" && !formData.supplier_id) {
        alert("Please select a supplier for exchange");
        return;
      }

      // Prepare submission data
      const submissionData = {
        type: formData.type,
        supplier_id: formData.supplier_id || undefined,
        date: formData.date,
        invoice_no: formData.invoice_no || undefined,
        return_total: returnTotal, // Now returnTotal is available here
        suppliers_returnable_amount: formData.suppliers_returnable_amount,
        supplier_due_now: formData.supplier_due_now,
        supplier_total_due: formData.supplier_total_due,
        supplier_returned_amount: formData.supplier_returned_amount,
        note: formData.note || undefined,
        status: formData.status,
        items: selectedProductVariants.map((variant) => ({
          variantId: variant.variantId,
          productId: variant.productId,
          regular_price: variant.regular_price,
          return_unit: variant.return_unit,
          subtotal: variant.subtotal,
        })),
      };

      console.log("Submitting return purchase:", submissionData);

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
          errorData.message || "Failed to create return purchase"
        );
      }

      const result = await response.json();

      console.log(
        "Return purchase created successfully:",
        result.data.returnPurchase
      );

      // Show success message
      alert("Return purchase created successfully!");

      // Reset form and close dialog
      resetForm();
      setOpen(false);
    } catch (error) {
      console.error("Error creating return purchase:", error);
      // alert(error.message || "Failed to create return purchase");
    }
  };

  const handleCancel = () => {
    resetForm();
    setOpen(false);
  };

  const resetForm = () => {
    setSelectedProductVariants([]);
    setFormData({
      type: "",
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
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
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
        <form onSubmit={handleSubmit}>
          <ReturnPurchaseFormContent
            productVariants={productVariants}
            selectedProductVariants={selectedProductVariants}
            onProductVariantAdd={handleProductVariantAdd}
            onProductVariantRemove={handleProductVariantRemove}
            onProductVariantUpdate={handleProductVariantUpdate}
            suppliers={suppliers}
            formData={formData}
            onFormDataChange={handleFormDataChange}
            // returnTotal={returnTotal} // Pass returnTotal as prop
          />
          <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={selectedProductVariants.length === 0 || !formData.type}
            >
              Save Return
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ReturnPurchaseForm;
