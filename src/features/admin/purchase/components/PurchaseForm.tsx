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
import { Trash2, Loader2, Check, ChevronsUpDown } from "lucide-react";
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
import { cn } from "@/lib/utils";
import ProductSearch from "./ProductSearch";
import { purchaseSchema } from "../validations/purchase.validation";
import Image from "next/image";
import { createPurchase } from "../lib/api/purchase.api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Supplier } from "../../suppliers/types/supplier.types";
import { ProductWithVariant } from "../types/purchase.types";
import { createPaymentHistory } from "../../paymentHistory/lib/api/paymentHistory.api";
import HeaderPurchase from "./HeaderPurchase";
import { getDefaultInvoiceNo } from "../utils/invoiceGenerator";
import { formatCurrency } from "@/utils/formatCurrency";
import { getFullUrl } from "@/lib/uploadToCloud";

type PurchaseFormData = z.infer<typeof purchaseSchema>;

export default function PurchaseForm({ suppliers }: { suppliers: Supplier[] }) {
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [searchMode, setSearchMode] = useState<"single" | "bulk">("single");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openSupplier, setOpenSupplier] = useState(false);
  const router = useRouter();

  const form = useForm<PurchaseFormData>({
    resolver: zodResolver(purchaseSchema),
    defaultValues: {
      products: [],
      supplierId: "",
      date: new Date().toISOString().split("T")[0],
      invoiceNo: getDefaultInvoiceNo(),
      productTotal: 0,
      discount: 0,
      supplierPayableAmount: 0,
      supplierPaidAmount: 0,
      supplierDueNow: 0,
      supplierTotalDue: 0,
      otherCost: 0,
      grandTotal: 0,
      note: "",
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
  const watchedSupplierId = form.watch("supplierId");

  const recalculateTotals = useCallback(() => {
    try {
      const productTotal = watchedProducts.reduce(
        (sum, product) => sum + (product.subtotal || 0),
        0
      );
      const supplierPayableAmount = productTotal - (watchedDiscount || 0);
      const supplierDueNow =
        supplierPayableAmount - (watchedSupplierPaidAmount || 0);

      // Find the selected supplier to get their previous_due
      const selectedSupplier = suppliers.find(
        (supplier) => supplier._id === watchedSupplierId
      );
      const supplierTotalDue =
        supplierDueNow + (selectedSupplier?.previous_due || 0);

      form.setValue("productTotal", productTotal, { shouldValidate: true });
      form.setValue("supplierPayableAmount", supplierPayableAmount, {
        shouldValidate: true,
      });
      form.setValue("supplierDueNow", supplierDueNow, { shouldValidate: true });
      form.setValue("supplierTotalDue", supplierTotalDue, {
        shouldValidate: true,
      });
      form.setValue(
        "grandTotal",
        supplierPayableAmount + (watchedOtherCost || 0),
        {
          shouldValidate: true,
        }
      );
    } catch (error) {
      console.error("Error recalculating totals:", error);
      toast.error("Error updating totals. Please try again.");
    }
  }, [
    watchedProducts,
    watchedDiscount,
    watchedOtherCost,
    watchedSupplierPaidAmount,
    watchedSupplierId,
    suppliers,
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
          image: product.product_id.images?.[0] || "/productPlaceholder.png",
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
            image: product.product_id.images?.[0] || "/productPlaceholder.png",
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
        invoice_no: data.invoiceNo,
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
          purchase_unit: product.purchaseUnit || 0,
          subtotal: product.subtotal || 0,
        })),
      };

      const response = await createPurchase(purchaseData);
      if (data.supplierPaidAmount > 0) {
        const paymentData = {
          supplier_id: data.supplierId,
          payment_date: new Date(data.date).toISOString(),
          amount: data.supplierPaidAmount,
          payment_note: data.note || "",
        };
        const response = await createPaymentHistory(paymentData);
      }

      toast.success("Purchase created successfully!");
      router.push("/admin/inventory/purchase");
    } catch (error: any) {
      console.error("Error during submission:", error);
      toast.error(
        error.response?.data?.error.message ||
          "Error creating purchase. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-background via-muted/20 to-primary/5 ">
      <div className=" mx-auto  ">
        <HeaderPurchase
          title="Purchase Create"
          subtitle="Create and manage your purchases efficiently."
        />

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
          <Card className="gradient-card shadow-card border-dashed border-primary/30 border-2 gap-0">
            <CardHeader className="border-b border-border/50 pb-0  gap-0">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                <span className="text-2xl">🔍</span>
                Search Products
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <span>📦</span>
                    Search Product (Single)
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start h-10 text-sm text-left bg-gradient-to-r from-background to-muted/50 border border-dashed border-primary/30 hover:border-primary/60 hover:bg-primary/5 transition-all duration-300 focus-visible:ring-0 focus-visible:ring-offset-0"
                    onClick={() => {
                      setSearchMode("single");
                      setShowProductSearch(true);
                    }}
                  >
                    <span className="mr-2">🔍</span>
                    <span className="text-muted-foreground">
                      Click to search products...
                    </span>
                  </Button>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <span>📦</span>
                    Search Product (Bulk Variation)
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start h-10 text-sm text-left bg-gradient-to-r from-background to-muted/50 border border-dashed border-primary/30 hover:border-primary/60 hover:bg-primary/5 transition-all duration-300 focus-visible:ring-0 focus-visible:ring-offset-0"
                    onClick={() => {
                      setSearchMode("bulk");
                      setShowProductSearch(true);
                    }}
                  >
                    <span className="mr-2">🛒</span>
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

          <Card className="gradient-card shadow-card border-2 border-dashed border-primary/30 gap-0">
            <CardHeader className="border-b border-border/50 pb-0">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                  <span className="text-2xl">🛒</span>
                  Listed Products
                </CardTitle>
                {fields.length > 0 && (
                  <Badge
                    variant="secondary"
                    className="px-3 py-1 text-xs font-semibold bg-gradient-to-r from-primary to-primary text-white"
                  >
                    {fields.length} {fields.length === 1 ? "item" : "items"}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-4">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-2 border-primary/20 bg-white">
                      <th className="text-left p-4 font-medium text-foreground">
                        Name
                      </th>
                      <th className="text-left p-4 font-medium text-foreground">
                        Image
                      </th>
                      <th className="text-left p-4 font-medium text-foreground">
                        Variation
                      </th>
                      <th className="text-left p-4 font-medium text-foreground">
                        SKU
                      </th>
                      <th className="text-left p-4 font-medium text-foreground">
                        Unit Cost*
                      </th>
                      <th className="text-left p-4 font-medium text-foreground">
                        Purchase Unit*
                      </th>
                      <th className="text-left p-4 font-medium text-foreground">
                        Subtotal*
                      </th>
                      <th className="text-left p-4 font-medium text-foreground">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {fields.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-12">
                          <div className="flex flex-col items-center justify-center space-y-3">
                            <div className="text-6xl">📦</div>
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
                              className="gradient-primary text-primary-foreground hover:opacity-90 hover:scale-105 transition-all duration-300 shadow-elevated focus-visible:ring-0 focus-visible:ring-offset-0 text-sm h-9"
                            >
                              <span className="mr-1">➕</span>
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
                                src={
                                  getFullUrl(field.image!) ||
                                  "/productPlaceholder.png"
                                }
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
                                className="w-28 h-9 text-sm border focus:border-primary/50 bg-background focus-visible:ring-0 focus-visible:ring-offset-0"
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
                                className="w-24 h-9 text-sm border focus:border-primary/50 bg-background focus-visible:ring-0 focus-visible:ring-offset-0"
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
                            <div className="font-medium text-base text-primary">
                              ৳
                              {watchedProducts[index]?.subtotal?.toFixed(2) ||
                                "0.00"}
                            </div>
                          </td>
                          <td className="p-4">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              className="focus-visible:ring-0 focus-visible:ring-offset-0 h-8 hover:scale-105 transition-transform"
                              onClick={() => {
                                remove(index);
                                recalculateTotals();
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
              {form.formState.errors.products?.root && (
                <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-destructive font-medium">
                    {form.formState.errors.products.root.message}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="gradient-card shadow-card border-2 border-dashed border-primary/30 gap-0">
            <CardHeader className="border-b border-border/50 pb-0">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                <span className="text-2xl">📄</span>
                Purchase Details
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 space-y-6 pt-4">
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <span>📅</span>
                  Basic Information
                </h3>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="supplier" className="text-sm font-medium">
                      Supplier*
                    </Label>
                    <Popover open={openSupplier} onOpenChange={setOpenSupplier}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={openSupplier}
                          className="w-full justify-between h-10 text-sm border focus-visible:ring-0 focus-visible:ring-offset-0"
                        >
                          {form.watch("supplierId")
                            ? suppliers.find(
                                (supplier) =>
                                  supplier._id === form.watch("supplierId")
                              )?.name
                            : "Choose a supplier..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0" align="start">
                        <Command>
                          <CommandInput
                            placeholder="Search supplier..."
                            className="h-9"
                          />
                          <CommandList>
                            <CommandEmpty>No supplier found.</CommandEmpty>
                            <CommandGroup>
                              {suppliers?.map((supplier) => (
                                <CommandItem
                                  key={supplier._id}
                                  value={supplier.name}
                                  onSelect={() => {
                                    form.setValue("supplierId", supplier._id, {
                                      shouldValidate: true,
                                    });
                                    setOpenSupplier(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      form.watch("supplierId") === supplier._id
                                        ? "opacity-100"
                                        : "opacity-0"
                                    )}
                                  />
                                  {supplier.name} (
                                  {formatCurrency(supplier.previous_due ?? 0)})
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    {form.formState.errors.supplierId && (
                      <p className="text-destructive text-xs font-medium">
                        {form.formState.errors.supplierId.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date" className="text-sm font-medium">
                      Date*
                    </Label>
                    <Input
                      type="date"
                      className="h-10 text-sm border focus:border-primary/50 bg-background focus-visible:ring-0 focus-visible:ring-offset-0"
                      {...form.register("date", {
                        onChange: () => form.trigger("date"),
                      })}
                    />
                    {form.formState.errors.date && (
                      <p className="text-destructive text-xs font-medium">
                        {form.formState.errors.date.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="invoiceNo" className="text-sm font-medium">
                      Invoice/Chalan No
                    </Label>
                    <Input
                      type="text"
                      className="h-10 text-sm border focus:border-primary/50 bg-background focus-visible:ring-0 focus-visible:ring-offset-0"
                      placeholder="CH001"
                      {...form.register("invoiceNo")}
                    />
                    {form.formState.errors.invoiceNo && (
                      <p className="text-destructive text-xs font-medium">
                        {form.formState.errors.invoiceNo.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <span>💰</span>
                  Financial Details
                </h3>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">
                      Product Total*
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      readOnly
                      className="h-10 text-sm bg-muted/50 border font-semibold text-primary focus-visible:ring-0 focus-visible:ring-offset-0"
                      value={form.watch("productTotal").toFixed(2)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="discount" className="text-sm font-medium">
                      Discount*
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      className="h-10 text-sm border focus:border-primary/50 bg-background focus-visible:ring-0 focus-visible:ring-offset-0"
                      placeholder="0.00"
                      {...form.register("discount", {
                        valueAsNumber: true,
                        onChange: () => recalculateTotals(),
                      })}
                    />
                    {form.formState.errors.discount && (
                      <p className="text-destructive text-xs font-medium">
                        {form.formState.errors.discount.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">
                      Supplier Payable Amount*
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      readOnly
                      className="h-10 text-sm bg-muted/50 border font-semibold text-primary focus-visible:ring-0 focus-visible:ring-offset-0"
                      value={form.watch("supplierPayableAmount").toFixed(2)}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="supplierPaidAmount"
                      className="text-sm font-medium"
                    >
                      Supplier Paid Amount*
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      className="h-10 text-sm border focus:border-primary/50 bg-background focus-visible:ring-0 focus-visible:ring-offset-0"
                      placeholder="0.00"
                      {...form.register("supplierPaidAmount", {
                        valueAsNumber: true,
                        onChange: () => recalculateTotals(),
                      })}
                    />
                    {form.formState.errors.supplierPaidAmount && (
                      <p className="text-destructive text-xs font-medium">
                        {form.formState.errors.supplierPaidAmount.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">
                      Supplier Due Now
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      readOnly
                      className="h-10 text-sm bg-muted/50 border font-semibold text-primary focus-visible:ring-0 focus-visible:ring-offset-0"
                      value={form.watch("supplierDueNow").toFixed(2)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">
                      Supplier Total Due
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      readOnly
                      className="h-10 text-sm bg-muted/50 border font-semibold text-primary focus-visible:ring-0 focus-visible:ring-offset-0"
                      value={form.watch("supplierTotalDue").toFixed(2)}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="otherCost" className="text-sm font-medium">
                      Other Cost
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      className="h-10 text-sm border focus:border-primary/50 bg-background focus-visible:ring-0 focus-visible:ring-offset-0"
                      placeholder="0.00"
                      {...form.register("otherCost", {
                        valueAsNumber: true,
                        onChange: () => recalculateTotals(),
                      })}
                    />
                    <p className="text-xs text-muted-foreground bg-muted/30 p-2 rounded border border-border/50">
                      <strong>Note:</strong> The Other Cost will distribute to
                      the product average purchase price & it's not supplier
                      payable amount.
                    </p>
                    {form.formState.errors.otherCost && (
                      <p className="text-destructive text-xs font-medium">
                        {form.formState.errors.otherCost.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Grand Total</Label>
                    <div className="relative">
                      <Input
                        type="number"
                        step="0.01"
                        readOnly
                        className="h-10 bg-gradient-to-r from-primary/10 to-primary/10 border-2 border-primary/30 font-bold text-lg text-primary pr-10 focus-visible:ring-0 focus-visible:ring-offset-0"
                        value={form.watch("grandTotal").toFixed(2)}
                      />
                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-lg">
                        💰
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <span>📝</span>
                  Additional Notes
                </h3>
                <div className="space-y-2">
                  <Label htmlFor="note" className="text-sm font-medium">
                    Note
                  </Label>
                  <Textarea
                    className="min-h-20 text-sm border focus:border-primary/50 bg-background resize-none focus-visible:ring-0 focus-visible:ring-offset-0"
                    {...form.register("note")}
                    placeholder="Enter any additional notes or special instructions..."
                    rows={4}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col items-center space-y-4 pb-8">
            <Button
              type="submit"
              size="lg"
              className="gradient-primary text-primary-foreground px-10 py-3 text-base font-medium hover:opacity-90 hover:scale-105 transition-all duration-300 shadow-elevated focus-visible:ring-0 focus-visible:ring-offset-0"
              disabled={fields.length === 0 || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Purchase Submitting...
                </>
              ) : (
                <>
                  <span className="mr-2">📋</span>
                  Submit Purchase
                </>
              )}
            </Button>

            <div className="text-center space-y-2">
              <p className="text-xs text-muted-foreground bg-muted/30 px-3 py-2 rounded border border-border/50">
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
