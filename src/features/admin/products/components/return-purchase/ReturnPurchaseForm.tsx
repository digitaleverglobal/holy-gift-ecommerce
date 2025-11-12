"use client";
import { Button } from "@/components/ui/button";
import { PlusIcon, Trash2Icon } from "lucide-react";
import React, { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Product } from "../../types/products.types";
import {
  SelectComboWithSearch,
  SelectComboWithSearchOption,
} from "@/features/admin/order-management/orders/components/SelectWithSearch";
import { ISupplier } from "@/features/admin/supplier/types/supplier.types";
import Image from "next/image";

interface SelectedProduct {
  id: string;
  title: string;
  image: string;
  regular_price: number;
  return_unit: number;
  subtotal: number;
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

// Your form component
const ReturnPurchaseFormContent = ({
  products,
  selectedProducts,
  onProductAdd,
  onProductRemove,
  onProductUpdate,
  suppliers,
  formData,
  onFormDataChange,
}: {
  products: Product[];
  selectedProducts: SelectedProduct[];
  onProductAdd: (product: SelectedProduct) => void;
  onProductRemove: (productId: string) => void;
  onProductUpdate: (productId: string, field: string, value: number) => void;
  suppliers: ISupplier[];
  formData: ReturnFormData;
  onFormDataChange: (
    field: keyof ReturnFormData,
    value: string | number
  ) => void;
}) => {
  // Convert products to SelectComboWithSearch options
  const productOptions: SelectComboWithSearchOption[] = products.map(
    (product) => ({
      value: product._id,
      label: product.title,
      sku: product.SKU,
      disabled: product.status !== "active",
    })
  );

  const handleProductSelect = (productId: string) => {
    if (!productId) return;

    const product = products.find((p) => p._id === productId);
    if (!product) return;

    // Check if product already exists in selected products
    const existingProduct = selectedProducts.find((p) => p.id === productId);
    if (existingProduct) {
      // If exists, increase quantity by 1
      onProductUpdate(
        productId,
        "return_unit",
        existingProduct.return_unit + 1
      );
    } else {
      // If new, add to list
      const newProduct: SelectedProduct = {
        id: product._id,
        title: product.title,
        image: product.images[0] || "/placeholder-image.jpg",
        regular_price: product.regular_price,
        return_unit: 1,
        subtotal: product.regular_price,
      };
      onProductAdd(newProduct);
    }
  };

  const calculateSubtotal = (price: number, quantity: number) => {
    return price * quantity;
  };

  const handleQuantityChange = (productId: string, quantity: number) => {
    if (quantity < 1) return;

    const product = selectedProducts.find((p) => p.id === productId);
    if (product) {
      onProductUpdate(productId, "return_unit", quantity);
      const subtotal = calculateSubtotal(product.regular_price, quantity);
      onProductUpdate(productId, "subtotal", subtotal);
    }
  };

  const handlePriceChange = (productId: string, price: number) => {
    if (price < 0) return;

    const product = selectedProducts.find((p) => p.id === productId);
    if (product) {
      onProductUpdate(productId, "regular_price", price);
      const subtotal = calculateSubtotal(price, product.return_unit);
      onProductUpdate(productId, "subtotal", subtotal);
    }
  };

  // Calculate total return amount
  const returnTotal = useMemo(() => {
    return selectedProducts.reduce(
      (total, product) => total + product.subtotal,
      0
    );
  }, [selectedProducts]);

  // Update supplier calculations when supplier or return total changes
  React.useEffect(() => {
    if (formData.type === "return-to-supplier" && formData.supplier_id) {
      const selectedSupplier = suppliers.find(
        (s) => s._id.toString() === formData.supplier_id
      );
      if (selectedSupplier) {
        const suppliersReturnableAmount = returnTotal;
        const supplierTotalDue = selectedSupplier.previous_due;
        const supplierDueNow = supplierTotalDue - returnTotal;

        onFormDataChange(
          "suppliers_returnable_amount",
          suppliersReturnableAmount
        );
        onFormDataChange("supplier_total_due", supplierTotalDue);
        onFormDataChange("supplier_due_now", supplierDueNow);

        // Set supplier returned amount to return total by default
        if (formData.supplier_returned_amount === 0) {
          onFormDataChange("supplier_returned_amount", returnTotal);
        }
      }
    }
  }, [
    returnTotal,
    formData.supplier_id,
    formData.type,
    suppliers,
    onFormDataChange,
  ]);

  // Update return total in parent component
  React.useEffect(() => {
    onFormDataChange("return_total", returnTotal);
  }, [returnTotal]); // Removed onFormDataChange from dependencies to prevent loop

  return (
    <div className="grid gap-6 py-4">
      {/* Product Selection */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Select Product *</label>
        <SelectComboWithSearch
          options={productOptions}
          placeholder="Search and select products..."
          noResultsText="No products found."
          value=""
          onChange={handleProductSelect}
          className="w-full"
        />
      </div>

      {/* Selected Products List */}
      {selectedProducts.length > 0 && (
        <div className="space-y-3">
          <label className="text-sm font-medium">Selected Products</label>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {selectedProducts.map((product) => (
              <div
                key={product.id}
                className="flex items-center gap-3 p-3 border rounded-lg bg-gray-50"
              >
                {/* Product Image */}
                <div className="flex-shrink-0 w-12 h-12 relative">
                  <Image
                    src={product.image}
                    alt={product.title}
                    fill
                    className="object-cover rounded"
                  />
                </div>

                {/* Product Details */}
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium truncate">
                    {product.title}
                  </h4>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {/* Regular Price */}
                    <div>
                      <label className="text-xs text-gray-500">Price</label>
                      <input
                        type="number"
                        value={product.regular_price}
                        onChange={(e) =>
                          handlePriceChange(
                            product.id,
                            parseFloat(e.target.value) || 0
                          )
                        }
                        className="w-full p-1 text-xs border rounded"
                        min="0"
                        step="0.01"
                      />
                    </div>

                    {/* Return Unit */}
                    <div>
                      <label className="text-xs text-gray-500">Qty</label>
                      <input
                        type="number"
                        value={product.return_unit}
                        onChange={(e) =>
                          handleQuantityChange(
                            product.id,
                            parseInt(e.target.value) || 1
                          )
                        }
                        className="w-full p-1 text-xs border rounded"
                        min="1"
                      />
                    </div>

                    {/* Subtotal */}
                    <div>
                      <label className="text-xs text-gray-500">Subtotal</label>
                      <input
                        type="number"
                        value={product.subtotal.toFixed(2)}
                        readOnly
                        className="w-full p-1 text-xs border rounded bg-gray-100"
                      />
                    </div>
                  </div>
                </div>

                {/* Delete Button */}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onProductRemove(product.id)}
                  className="flex-shrink-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2Icon className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          {/* Total Display */}
          <div className="flex justify-end pt-2 border-t">
            <div className="text-sm font-medium">
              Total Return Amount: ${returnTotal.toFixed(2)}
            </div>
          </div>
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
                      key={supplier._id.toString()}
                      value={supplier._id.toString()}
                    >
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Return Total</label>
                  <input
                    type="number"
                    value={returnTotal.toFixed(2)}
                    readOnly
                    className="w-full p-2 border rounded-md bg-gray-100"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Suppliers Returnable Amount
                  </label>
                  <input
                    type="number"
                    value={formData.suppliers_returnable_amount.toFixed(2)}
                    readOnly
                    className="w-full p-2 border rounded-md bg-gray-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">
                    Supplier Due Now
                  </label>
                  <input
                    type="number"
                    value={formData.supplier_due_now.toFixed(2)}
                    readOnly
                    className="w-full p-2 border rounded-md bg-gray-100"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Supplier Total Due
                  </label>
                  <input
                    type="number"
                    value={formData.supplier_total_due.toFixed(2)}
                    readOnly
                    className="w-full p-2 border rounded-md bg-gray-100"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">
                  Supplier Returned Amount *
                </label>
                <input
                  type="number"
                  value={formData.supplier_returned_amount}
                  onChange={(e) =>
                    onFormDataChange(
                      "supplier_returned_amount",
                      parseFloat(e.target.value) || 0
                    )
                  }
                  className="w-full p-2 border rounded-md"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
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
                        key={supplier._id.toString()}
                        value={supplier._id.toString()}
                      >
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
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
const ReturnPurchaseForm = ({
  products,
  suppliers,
}: {
  products: Product[];
  suppliers: ISupplier[];
}) => {
  const [open, setOpen] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>(
    []
  );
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

  const handleProductAdd = (product: SelectedProduct) => {
    setSelectedProducts((prev) => [...prev, product]);
  };

  const handleProductRemove = (productId: string) => {
    setSelectedProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleProductUpdate = (
    productId: string,
    field: string,
    value: number
  ) => {
    setSelectedProducts((prev) =>
      prev.map((product) =>
        product.id === productId ? { ...product, [field]: value } : product
      )
    );
  };

  const handleFormDataChange = (
    field: keyof ReturnFormData,
    value: string | number
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (selectedProducts.length === 0) {
      alert("Please select at least one product");
      return;
    }

    if (!formData.type) {
      alert("Please select a return type");
      return;
    }

    // Additional validation for specific types
    if (formData.type === "return-to-supplier" && !formData.supplier_id) {
      alert("Please select a supplier for return to supplier");
      return;
    }

    if (formData.type === "exchange" && !formData.supplier_id) {
      alert("Please select a supplier for exchange");
      return;
    }

    // Prepare submission data
    const submissionData = {
      products: selectedProducts,
      ...formData,
    };

    console.log("Form submitted:", submissionData);

    // Reset form and close dialog
    resetForm();
    setOpen(false);
  };

  const handleCancel = () => {
    resetForm();
    setOpen(false);
  };

  const resetForm = () => {
    setSelectedProducts([]);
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
            products={products}
            selectedProducts={selectedProducts}
            onProductAdd={handleProductAdd}
            onProductRemove={handleProductRemove}
            onProductUpdate={handleProductUpdate}
            suppliers={suppliers}
            formData={formData}
            onFormDataChange={handleFormDataChange}
          />
          <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={selectedProducts.length === 0 || !formData.type}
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
