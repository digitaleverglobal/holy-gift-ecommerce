"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Trash2,
  Plus,
  Search,
  ShoppingCart,
  Package,
  DollarSign,
  Calendar,
  FileText,
  Wallet,
  Loader2,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ProductSearch from "./ProductSearch";
import { purchaseSchema } from "../validations/purchase.validation";
import Image from "next/image";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Supplier } from "../../suppliers/types/supplier.types";
import { ProductWithVariant, PurchaseForView } from "../types/purchase.types";
import { updatePaymentHistory } from "../../paymentHistory/lib/api/paymentHistory.api";
import { updatePurchase } from "../lib/api/purchase.api";

type PurchaseFormData = z.infer<typeof purchaseSchema>;

export default function EditPurchasePage({
  purchase,
  suppliers,
}: {
  purchase: PurchaseForView;
  suppliers: Supplier[];
}) {
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [searchMode, setSearchMode] = useState<"single" | "bulk">("single");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const form = useForm<PurchaseFormData>({
    resolver: zodResolver(purchaseSchema),
    defaultValues: {
      products: purchase.items.map((item) => ({
        id: item.product_variant_id._id,
        name: item.product_variant_id?.product_id.title || "Unknown Product",
        image:
          item.product_variant_id?.variant_wise_image?.[0] ||
          "/productPlaceholder.png",
        variation: item.product_variant_id?.variant_type || "Simple",
        sku: item.product_variant_id?.SKU || "N/A",
        unitCost: item.unit_cost || 0,
        purchaseUnit: item.purchase_unit || 1,
        subtotal: item.subtotal || 0,
      })),
      supplierId: purchase.supplier_id._id,
      date: new Date(purchase.purchase_date).toISOString().split("T")[0],
      invoiceNo: purchase.invoice_no || 0,
      productTotal: purchase.product_total || 0,
      discount: purchase.discount_amount || 0,
      supplierPayableAmount: purchase.supplier_payable_amount || 0,
      supplierPaidAmount: purchase.supplier_paid_amount || 0,
      supplierDueNow: purchase.supplier_due_now || 0,
      supplierTotalDue: purchase.supplier_total_due || 0,
      otherCost: purchase.other_cost || 0,
      grandTotal: purchase.grand_total || 0,
      note: purchase.purchase_note || "",
    },
    mode: "onChange",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "products",
  });

  const watchedProducts = form.watch("products");
  const watchedDiscount = form.watch("discount");
  const watchedOtherCost = form.watch("otherCost");
  const watchedSupplierPaidAmount = form.watch("supplierPaidAmount");

  const recalculateTotals = useCallback(() => {
    try {
      const productTotal = watchedProducts.reduce(
        (sum, product) => sum + (product.subtotal || 0),
        0
      );
      const supplierPayableAmount = productTotal - (watchedDiscount || 0);
      const supplierDueNow =
        supplierPayableAmount - (watchedSupplierPaidAmount || 0);
      const grandTotal = supplierPayableAmount + (watchedOtherCost || 0);

      form.setValue("productTotal", productTotal, { shouldValidate: true });
      form.setValue("supplierPayableAmount", supplierPayableAmount, {
        shouldValidate: true,
      });
      form.setValue("supplierDueNow", supplierDueNow, { shouldValidate: true });
      form.setValue("grandTotal", grandTotal, { shouldValidate: true });
    } catch (error) {
      console.error("Error recalculating totals:", error);
      toast.error("Error updating totals. Please try again.");
    }
  }, [
    watchedProducts,
    watchedDiscount,
    watchedOtherCost,
    watchedSupplierPaidAmount,
    form,
  ]);

  useEffect(() => {
    recalculateTotals();
  }, [recalculateTotals]);

  const updateSubtotal = useCallback(
    (index: number) => {
      try {
        const product = form.getValues(`products.${index}`);
        if (
          product &&
          product.unitCost !== undefined &&
          product.purchaseUnit !== undefined
        ) {
          const subtotal = product.unitCost * product.purchaseUnit;
          form.setValue(`products.${index}.subtotal`, subtotal, {
            shouldValidate: true,
          });
          recalculateTotals();
        }
      } catch (error) {
        console.error("Error updating subtotal:", error);
        toast.error("Error updating subtotal. Please try again.");
      }
    },
    [form, recalculateTotals]
  );

  const handleProductSelect = useCallback(
    (product: ProductWithVariant) => {
      try {
        append({
          id: product._id,
          name: product.product_id.title,
          image: product.variant_wise_image?.[0] || "/productPlaceholder.png",
          variation: product.variant_type || "Simple",
          sku: product.SKU,
          unitCost: 0,
          purchaseUnit: 1,
          subtotal: 0,
        });
        setShowProductSearch(false);
        recalculateTotals();
      } catch (error) {
        console.error("Error selecting product:", error);
        toast.error("Error adding product. Please try again.");
      }
    },
    [append, recalculateTotals]
  );

  const handleBulkProductSelect = useCallback(
    (products: ProductWithVariant[]) => {
      try {
        products.forEach((product) => {
          append({
            id: product._id,
            name: product.product_id.title,
            image: product.variant_wise_image?.[0] || "/productPlaceholder.png",
            variation: product.variant_type || "Simple",
            sku: product.SKU,
            unitCost: 0,
            purchaseUnit: 1,
            subtotal: 0,
          });
        });
        setShowProductSearch(false);
        recalculateTotals();
      } catch (error) {
        console.error("Error selecting bulk products:", error);
        toast.error("Error adding bulk products. Please try again.");
      }
    },
    [append, recalculateTotals]
  );

  const onSubmit = async (data: PurchaseFormData) => {
    setIsSubmitting(true);
    try {
      const purchaseData = {
        supplier_id: data.supplierId,
        purchase_date: new Date(data.date).toISOString(),
        invoice_no: Number(data.invoiceNo) || 0,
        product_total: data.productTotal,
        discount_amount: data.discount || 0,
        supplier_payable_amount: data.supplierPayableAmount,
        supplier_paid_amount: data.supplierPaidAmount || 0,
        supplier_due_now: data.supplierDueNow,
        supplier_total_due: data.supplierTotalDue || 0,
        other_cost: data.otherCost || 0,
        grand_total: data.grandTotal,
        purchase_note: data.note || "",
        items: data.products.map((product) => ({
          product_variant_id: product.id,
          unit_cost: product.unitCost || 0,
          purchase_unit: product.purchaseUnit || 1,
          subtotal: product.subtotal || 0,
        })),
      };

      await updatePurchase(purchase._id, purchaseData);

      if (data.supplierPaidAmount > 0) {
        const paymentData = {
          supplier_id: data.supplierId,
          payment_date: new Date(data.date).toISOString(),
          amount: data.supplierPaidAmount,
          payment_note: data.note || "",
        };
        await updatePaymentHistory(purchase._id, paymentData);
      }

      toast.success("Purchase updated successfully!");
      router.push("/admin/inventory/purchase");
    } catch (error: any) {
      console.error("Error during submission:", error);
      toast.error(
        error.response?.data?.error.message ||
          "Error updating purchase. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-background via-muted/20 to-primary/5">
      <div className="container mx-auto px-4 py-6">
        <div className="mb-4">
          <div className="relative rounded p-8 text-center bg-gradient-to-br from-orange-500 to-rose-500 transform hover:scale-[1.02] transition-all duration-300 overflow-hidden">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
            <div className="relative z-10">
              <h1 className="text-4xl font-extrabold text-white mb-3 tracking-tight drop-shadow-md">
                Edit Purchase
              </h1>
              <div className="mt-4 h-1 w-24 bg-white/30 mx-auto rounded-full"></div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"></div>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pb-8">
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

          {showProductSearch && (
            <ProductSearch
              onSelect={handleProductSelect}
              onSelectMultiple={handleBulkProductSelect}
              onClose={() => setShowProductSearch(false)}
              isBulkMode={searchMode === "bulk"}
            />
          )}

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
                      <th className="text-left p-4 font-semibold text-foreground">
                        Name
                      </th>
                      <th className="text-left p-4 font-semibold text-foreground">
                        Image
                      </th>
                      <th className="text-left p-4 font-semibold text-foreground">
                        Variation
                      </th>
                      <th className="text-left p-4 font-semibold text-foreground">
                        SKU
                      </th>
                      <th className="text-left p-4 font-semibold text-foreground">
                        Unit Cost*
                      </th>
                      <th className="text-left p-4 font-semibold text-foreground">
                        Purchase Unit*
                      </th>
                      <th className="text-left p-4 font-semibold text-foreground">
                        Subtotal*
                      </th>
                      <th className="text-left p-4 font-semibold text-foreground">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {fields.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-16">
                          <div className="flex flex-col items-center justify-center space-y-4">
                            <div className="p-6 rounded-full bg-gradient-to-br from-primary/20 to-primary/20">
                              <Package className="h-12 w-12 text-primary" />
                            </div>
                            <div className="space-y-2">
                              <h3 className="text-xl font-semibold text-foreground">
                                No products added yet
                              </h3>
                              <p className="text-muted-foreground max-w-md">
                                Use the search functionality above to find and
                                add products to your purchase order.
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
                          <td className="p-4">
                            <div className="font-medium text-foreground">
                              {field.name}
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="relative">
                              <Image
                                src={field.image || "/productPlaceholder.png"}
                                alt={field.name || "Product Image"}
                                height={60}
                                width={60}
                                className="w-12 h-12 object-cover rounded-lg shadow-sm border-2 border-primary/20"
                              />
                            </div>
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
                            <div className="space-y-1">
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                className="w-28 border-2 focus:border-primary/50 bg-background"
                                placeholder="0.00"
                                {...form.register(
                                  `products.${index}.unitCost`,
                                  {
                                    valueAsNumber: true,
                                    onChange: () => updateSubtotal(index),
                                  }
                                )}
                              />
                              {form.formState.errors.products?.[index]
                                ?.unitCost && (
                                <p className="text-destructive text-xs font-medium">
                                  {
                                    form.formState.errors.products[index]
                                      ?.unitCost?.message
                                  }
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="space-y-1">
                              <Input
                                type="number"
                                min="1"
                                className="w-24 border-2 focus:border-primary/50 bg-background"
                                placeholder="1"
                                {...form.register(
                                  `products.${index}.purchaseUnit`,
                                  {
                                    valueAsNumber: true,
                                    onChange: () => updateSubtotal(index),
                                  }
                                )}
                              />
                              {form.formState.errors.products?.[index]
                                ?.purchaseUnit && (
                                <p className="text-destructive text-xs font-medium">
                                  {
                                    form.formState.errors.products[index]
                                      ?.purchaseUnit?.message
                                  }
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="font-bold text-lg text-primary">
                              $
                              {watchedProducts[index]?.subtotal?.toFixed(2) ||
                                "0.00"}
                            </div>
                          </td>
                          <td className="p-4">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                remove(index);
                                recalculateTotals();
                              }}
                              className="hover:scale-105 transition-transform"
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
              {form.formState.errors.products?.root && (
                <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-destructive font-medium">
                    {form.formState.errors.products.root.message}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="gradient-card shadow-card border-2 border-dashed border-primary/30 pt-2">
            <CardHeader className="border-b border-border/50">
              <CardTitle className="flex items-center gap-3 text-2xl">
                <div className="p-2 rounded-lg bg-primary/20">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                Purchase Details
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6 space-y-8">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  Basic Information
                </h3>
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="supplier" className="text-base font-medium">
                      Supplier*
                    </Label>
                    <Select
                      onValueChange={(value) =>
                        form.setValue("supplierId", value, {
                          shouldValidate: true,
                        })
                      }
                      defaultValue={purchase.supplier_id._id}
                    >
                      <SelectTrigger className="h-12 border-2 focus:border-primary/50 bg-background w-full py-5">
                        <SelectValue placeholder="Choose a supplier..." />
                      </SelectTrigger>
                      <SelectContent>
                        {suppliers?.map((supplier) => (
                          <SelectItem key={supplier._id} value={supplier._id}>
                            {supplier.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {form.formState.errors.supplierId && (
                      <p className="text-destructive text-sm font-medium">
                        {form.formState.errors.supplierId.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date" className="text-base font-medium">
                      Date*
                    </Label>
                    <Input
                      type="date"
                      className="h-12 border-2 focus:border-primary/50 bg-background"
                      {...form.register("date", {
                        onChange: () => form.trigger("date"),
                      })}
                    />
                    {form.formState.errors.date && (
                      <p className="text-destructive text-sm font-medium">
                        {form.formState.errors.date.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="invoiceNo"
                      className="text-base font-medium"
                    >
                      Invoice/Chalan No
                    </Label>
                    <Input
                      type="number"
                      className="h-12 border-2 focus:border-primary/50 bg-background"
                      placeholder="Enter invoice number..."
                      {...form.register("invoiceNo", { valueAsNumber: true })}
                    />
                    {form.formState.errors.invoiceNo && (
                      <p className="text-destructive text-sm font-medium">
                        {form.formState.errors.invoiceNo.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-primary" />
                  Financial Details
                </h3>
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <Label className="text-base font-medium">
                      Product Total*
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      readOnly
                      className="h-12 bg-muted/50 border-2 font-bold text-lg text-primary"
                      value={form.watch("productTotal").toFixed(2)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="discount" className="text-base font-medium">
                      Discount*
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      className="h-12 border-2 focus:border-primary/50 bg-background"
                      placeholder="0.00"
                      {...form.register("discount", {
                        valueAsNumber: true,
                        onChange: () => recalculateTotals(),
                      })}
                    />
                    {form.formState.errors.discount && (
                      <p className="text-destructive text-sm font-medium">
                        {form.formState.errors.discount.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-base font-medium">
                      Supplier Payable Amount*
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      readOnly
                      className="h-12 bg-muted/50 border-2 font-bold text-lg text-primary"
                      value={form.watch("supplierPayableAmount").toFixed(2)}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <Label
                      htmlFor="supplierPaidAmount"
                      className="text-base font-medium"
                    >
                      Supplier Paid Amount*
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      className="h-12 border-2 focus:border-primary/50 bg-background"
                      placeholder="0.00"
                      {...form.register("supplierPaidAmount", {
                        valueAsNumber: true,
                        onChange: () => recalculateTotals(),
                      })}
                    />
                    {form.formState.errors.supplierPaidAmount && (
                      <p className="text-destructive text-sm font-medium">
                        {form.formState.errors.supplierPaidAmount.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-base font-medium">
                      Supplier Due Now
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      readOnly
                      className="h-12 bg-muted/50 border-2 font-bold text-lg text-primary"
                      value={form.watch("supplierDueNow").toFixed(2)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-base font-medium">
                      Supplier Total Due
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      readOnly
                      className="h-12 bg-muted/50 border-2 font-bold text-lg"
                      value={form.watch("supplierTotalDue").toFixed(2)}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label
                      htmlFor="otherCost"
                      className="text-base font-medium"
                    >
                      Other Cost
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      className="h-12 border-2 focus:border-primary/50 bg-background"
                      placeholder="0.00"
                      {...form.register("otherCost", {
                        valueAsNumber: true,
                        onChange: () => recalculateTotals(),
                      })}
                    />
                    <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-lg border border-border/50">
                      <strong>Note:</strong> The Other Cost will distribute to
                      the product average purchase price & it's not supplier
                      payable amount.
                    </p>
                    {form.formState.errors.otherCost && (
                      <p className="text-destructive text-sm font-medium">
                        {form.formState.errors.otherCost.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-base font-medium">Grand Total</Label>
                    <div className="relative">
                      <Input
                        type="number"
                        step="0.01"
                        readOnly
                        className="h-12 bg-gradient-to-r from-primary/10 to-primary/10 border-4 border-primary/30 font-bold text-2xl text-primary pr-12"
                        value={form.watch("grandTotal").toFixed(2)}
                      />
                      <Wallet className="absolute right-4 top-1/2 transform -translate-y-1/2 h-6 w-6 text-primary" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">
                  Additional Notes
                </h3>
                <div className="space-y-2">
                  <Label htmlFor="note" className="text-base font-medium">
                    Note
                  </Label>
                  <Textarea
                    className="min-h-24 border-2 focus:border-primary/50 bg-background resize-none"
                    {...form.register("note")}
                    placeholder="Enter any additional notes or special instructions..."
                    rows={4}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col items-center space-y-6 pb-8">
            <Button
              type="submit"
              size="lg"
              className="gradient-primary text-primary-foreground px-12 py-4 text-lg font-medium hover:opacity-90 hover:scale-105 transition-all duration-300 shadow-elevated"
              disabled={fields.length === 0 || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Updating Purchase...
                </>
              ) : (
                <>
                  <ShoppingCart className="h-5 w-5 mr-2" />
                  Update Purchase Order
                </>
              )}
            </Button>

            <div className="text-center space-y-2">
              <p className="text-sm text-muted-foreground bg-muted/30 px-4 py-2 rounded-lg border border-border/50">
                <strong>Required Fields:</strong> Fields marked with * are
                mandatory to complete the purchase order.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
