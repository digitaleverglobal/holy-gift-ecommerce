"use client";

import * as React from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Search,
  Trash2,
  ArrowLeft,
  ShoppingCart,
  Package,
  Loader2,
  Plus,
  FileText,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { toast } from "sonner";
import { ProductWithVariant } from "../../purchase/types/purchase.types";
import ProductSearch from "../../purchase/components/ProductSearch";
import { createStockAdjustment } from "../lib/stockMutation";

const stockAdjustmentSchema = z.object({
  note: z.string().optional(),
  products: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        variation: z.string(),
        sku: z.string(),
        image: z.string().optional(),
        stock: z.number().optional(),
        adjustmentQuantity: z
          .number()
          .min(1, "Adjustment quantity must be at least 1"),
        adjustmentType: z.enum(["addition", "subtraction"]),
        note: z.string().optional(),
      })
    )
    .min(1, "At least one product is required"),
});

type StockAdjustmentForm = z.infer<typeof stockAdjustmentSchema>;

export default function CreateStockAdjustmentPage() {
  const router = useRouter();
  const [showProductSearch, setShowProductSearch] = React.useState(false);
  const [searchMode, setSearchMode] = React.useState<"single" | "bulk">(
    "single"
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<StockAdjustmentForm>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      note: "",
      products: [],
    },
    mode: "onChange",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "products",
  });

  const handleProductSelect = React.useCallback(
    (product: ProductWithVariant) => {
      try {
        append({
          id: product._id,
          name: product.product_id.title,
          image: product.variant_wise_image?.[0] || "/productPlaceholder.png",
          variation: product.variant_type || "Simple",
          sku: product.SKU,
          stock: product.stock || 0,
          adjustmentQuantity: 1,
          adjustmentType: "addition" as "addition" | "subtraction",
          note: "",
        });
        setShowProductSearch(false);
      } catch (error) {
        console.error("Error selecting product:", error);
        toast.error("Error adding product. Please try again.");
      }
    },
    [append]
  );

  const onSubmit = async (data: StockAdjustmentForm) => {
    setIsSubmitting(true);
    try {
      const apiData = {
        note: data.note || "",
        items: data.products.map((product) => ({
          product_variant_id: product.id,
          adjustment_type:
            product.adjustmentType === "addition" ? "increase" : "decrease",
          adjustment_quantity: product.adjustmentQuantity,
        })),
      };

      await createStockAdjustment(apiData);
      toast.success("Stock adjustment created successfully!");
      router.push("/admin/inventory/stock-adjustment");
    } catch (error: any) {
      console.error("Error during submission:", error);
      toast.error(
        error.message || "Error creating stock adjustment. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const getAdjustmentIcon = (type: "addition" | "subtraction") => {
    return type === "addition" ? (
      <TrendingUp className="h-4 w-4 text-green-600" />
    ) : (
      <TrendingDown className="h-4 w-4 text-red-600" />
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg">
              <Package className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-2xl font-semibold bg-gradient-to-r from-gray-900 via-blue-800 to-indigo-800 bg-clip-text text-transparent">
              Create Stock Adjustment
            </h1>
          </div>
          <p className="text-gray-600 text-lg">
            Manage your inventory by adding or removing stock quantities
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* Product Search Section */}
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardHeader className="border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
                <CardTitle className="flex items-center gap-3 text-xl font-semibold text-gray-800">
                  <div className="p-2 rounded-lg bg-blue-100">
                    <Search className="h-5 w-5 text-blue-600" />
                  </div>
                  Add Products to Adjustment
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="max-w-md">
                  <FormLabel className="text-sm font-medium text-gray-700 mb-3 block">
                    Search and select products to adjust
                  </FormLabel>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="w-full justify-start h-12 text-left border-2 border-dashed border-blue-200 hover:border-blue-400 hover:bg-blue-50 transition-all duration-200 group"
                    onClick={() => {
                      setSearchMode("single");
                      setShowProductSearch(true);
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-1 rounded-md bg-blue-100 group-hover:bg-blue-200 transition-colors">
                        <Plus className="h-4 w-4 text-blue-600" />
                      </div>
                      <span className="text-gray-600 group-hover:text-gray-800">
                        Click to search and add products...
                      </span>
                    </div>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {showProductSearch && (
              <ProductSearch
                onSelect={handleProductSelect}
                onClose={() => setShowProductSearch(false)}
              />
            )}

            {/* Products Table Section */}
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardHeader className="border-b border-gray-100 bg-gradient-to-r from-green-50 to-emerald-50">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3 text-xl font-semibold text-gray-800">
                    <div className="p-2 rounded-lg bg-green-100">
                      <ShoppingCart className="h-5 w-5 text-green-600" />
                    </div>
                    Selected Products
                  </CardTitle>
                  {fields.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="px-3 py-1 text-sm font-medium bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border border-green-200"
                    >
                      {fields.length} {fields.length === 1 ? "item" : "items"}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50 border-b-2 border-gray-200">
                        <TableHead className="font-semibold text-gray-700 py-4">
                          Product
                        </TableHead>
                        <TableHead className="font-semibold text-gray-700 py-4">
                          Image
                        </TableHead>
                        <TableHead className="font-semibold text-gray-700 py-4">
                          Variation
                        </TableHead>
                        <TableHead className="font-semibold text-gray-700 py-4">
                          SKU
                        </TableHead>
                        <TableHead className="font-semibold text-gray-700 py-4">
                          Current Stock
                        </TableHead>
                        <TableHead className="font-semibold text-gray-700 py-4">
                          Quantity <span className="text-red-500">*</span>
                        </TableHead>
                        <TableHead className="font-semibold text-gray-700 py-4">
                          Type <span className="text-red-500">*</span>
                        </TableHead>
                        {/* <TableHead className="font-semibold text-gray-700 py-4">
                          Note
                        </TableHead> */}
                        <TableHead className="font-semibold text-gray-700 py-4">
                          Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fields.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={9} className="py-16">
                            <div className="flex flex-col items-center justify-center space-y-6">
                              <div className="p-8 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100">
                                <Package className="h-16 w-16 text-blue-500" />
                              </div>
                              <div className="text-center space-y-2">
                                <h3 className="text-xl font-semibold text-gray-800">
                                  No products selected
                                </h3>
                                <p className="text-gray-500 max-w-md">
                                  Start by searching and selecting products to
                                  create your stock adjustment.
                                </p>
                              </div>
                              <Button
                                type="button"
                                onClick={() => setShowProductSearch(true)}
                                className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg transition-all duration-200 hover:shadow-xl"
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Your First Product
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        fields.map((field, index) => (
                          <TableRow
                            key={field.id}
                            className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors"
                          >
                            <TableCell className="py-4">
                              <div className="font-medium text-gray-900 max-w-[200px] truncate">
                                {field.name}
                              </div>
                            </TableCell>
                            <TableCell className="py-4">
                              <div className="relative">
                                <Image
                                  src={field.image || "/productPlaceholder.png"}
                                  alt={field.name || "Product Image"}
                                  height={48}
                                  width={48}
                                  className="w-12 h-12 object-cover rounded-lg shadow-sm border border-gray-200"
                                />
                              </div>
                            </TableCell>
                            <TableCell className="py-4">
                              <Badge
                                variant="outline"
                                className="bg-blue-50 border-blue-200 text-blue-700 font-medium"
                              >
                                {field.variation || "Simple"}
                              </Badge>
                            </TableCell>
                            <TableCell className="py-4">
                              <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono text-gray-700">
                                {field.sku.length > 12
                                  ? field.sku.substring(0, 12) + "..."
                                  : field.sku}
                              </code>
                            </TableCell>
                            <TableCell className="py-4">
                              <div className="flex items-center gap-2">
                                <div
                                  className={`w-2 h-2 rounded-full ${
                                    (field.stock ?? 0) < 5
                                      ? "bg-red-400"
                                      : "bg-green-400"
                                  }`}
                                />
                                <span
                                  className={`font-semibold ${
                                    (field.stock ?? 0) < 5
                                      ? "text-red-600"
                                      : "text-green-600"
                                  }`}
                                >
                                  {field.stock ?? 0}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="py-4">
                              <div className="space-y-1">
                                <Input
                                  type="number"
                                  min="1"
                                  className="w-20 border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                                  {...form.register(
                                    `products.${index}.adjustmentQuantity`,
                                    {
                                      valueAsNumber: true,
                                    }
                                  )}
                                />
                                {form.formState.errors.products?.[index]
                                  ?.adjustmentQuantity && (
                                  <p className="text-red-500 text-xs font-medium">
                                    {
                                      form.formState.errors.products[index]
                                        ?.adjustmentQuantity?.message
                                    }
                                  </p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="py-4">
                              <Select
                                onValueChange={(value) =>
                                  form.setValue(
                                    `products.${index}.adjustmentType`,
                                    value as "addition" | "subtraction",
                                    { shouldValidate: true }
                                  )
                                }
                                defaultValue={field.adjustmentType}
                              >
                                <SelectTrigger className="w-32 border border-gray-300 focus:border-blue-500">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem
                                    value="addition"
                                    className="flex items-center gap-2"
                                  >
                                    <div className="flex items-center gap-2">
                                      <TrendingUp className="h-4 w-4 text-green-600" />
                                      <span>Addition</span>
                                    </div>
                                  </SelectItem>
                                  <SelectItem
                                    value="subtraction"
                                    className="flex items-center gap-2"
                                  >
                                    <div className="flex items-center gap-2">
                                      <TrendingDown className="h-4 w-4 text-red-600" />
                                      <span>Subtraction</span>
                                    </div>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </TableCell>
                            {/* <TableCell className="py-4">
                              <Input
                                placeholder="Optional note"
                                className="w-32 border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                                {...form.register(`products.${index}.note`)}
                              />
                            </TableCell> */}
                            <TableCell className="py-4">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => remove(index)}
                                className="bg-red-500 hover:bg-red-600 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
                {form.formState.errors.products?.root && (
                  <div className="mx-6 mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-700 font-medium">
                      {form.formState.errors.products.root.message}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Notes Section */}
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardHeader className="border-b border-gray-100 bg-gradient-to-r from-purple-50 to-pink-50">
                <CardTitle className="flex items-center gap-3 text-xl font-semibold text-gray-800">
                  <div className="p-2 rounded-lg bg-purple-100">
                    <FileText className="h-5 w-5 text-purple-600" />
                  </div>
                  Additional Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <FormField
                  control={form.control}
                  name="note"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Adjustment Notes (Optional)
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter any additional notes for this stock adjustment..."
                          className="min-h-24 border border-gray-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Submit Section */}
            <div className="flex flex-col gap-4 pt-4">
              <Button
                type="submit"
                size="lg"
                className="max-w-fit bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 text-white px-8 py-3 shadow-lg hover:shadow-xl transition-all duration-200 font-semibold"
                disabled={fields.length === 0 || isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Processing Adjustment...
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-5 w-5 mr-2" />
                    Create Stock Adjustment
                  </>
                )}
              </Button>
              <p className="text-sm text-gray-500 flex items-center gap-1">
                <span className="text-red-500 font-medium">*</span>
                Required fields must be completed before submission
              </p>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
