// "use client";

// import * as React from "react";
// import { useFieldArray, useForm } from "react-hook-form";
// import { zodResolver } from "@hookform/resolvers/zod";
// import * as z from "zod";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Textarea } from "@/components/ui/textarea";
// import {
//   Form,
//   FormControl,
//   FormField,
//   FormItem,
//   FormLabel,
//   FormMessage,
// } from "@/components/ui/form";
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from "@/components/ui/table";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Search, Trash2, ArrowLeft, ShoppingCart, Package } from "lucide-react";
// import { useRouter } from "next/navigation";
// import { Badge } from "@/components/ui/badge";
// import Image from "next/image";
// import { toast } from "sonner";
// import { ProductWithVariant } from "../../purchase/types/purchase.types";
// import ProductSearch from "../../purchase/components/ProductSearch";

// const stockAdjustmentSchema = z.object({
//   note: z.string().min(1, "Note is required"),
//   products: z
//     .array(
//       z.object({
//         id: z.string(),
//         name: z.string(),
//         variation: z.string(),
//         sku: z.string(),
//         image: z.string().optional(),
//         stock: z.number().optional(), // Optional as it may not always be provided
//         adjustmentQuantity: z
//           .number()
//           .min(1, "Adjustment quantity must be at least 1"),
//         adjustmentType: z.enum(["addition", "subtraction"]),
//         note: z.string().optional(),
//       })
//     )
//     .min(1, "At least one product is required"),
// });

// type StockAdjustmentForm = z.infer<typeof stockAdjustmentSchema>;

// export default function CreateStockAdjustmentPage() {
//   const router = useRouter();
//   const [showProductSearch, setShowProductSearch] = React.useState(false);
//   const [searchMode, setSearchMode] = React.useState<"single" | "bulk">(
//     "single"
//   );

//   const form = useForm<StockAdjustmentForm>({
//     resolver: zodResolver(stockAdjustmentSchema),
//     defaultValues: {
//       note: "",
//       products: [],
//     },
//     mode: "onChange",
//   });

//   const { fields, append, remove } = useFieldArray({
//     control: form.control,
//     name: "products",
//   });

//   const handleProductSelect = React.useCallback(
//     (product: ProductWithVariant) => {
//       try {
//         append({
//           id: product._id,
//           name: product.product_id.title,
//           image: product.variant_wise_image?.[0] || "/productPlaceholder.png",
//           variation: product.variant_type || "Simple",
//           sku: product.SKU,
//           stock: product.stock || 0, // Assuming ProductWithVariant has an available field or defaults to 0
//           adjustmentQuantity: 1,
//           adjustmentType: "Addition" as "addition" | "subtraction",
//           note: "",
//         });
//         setShowProductSearch(false);
//       } catch (error) {
//         console.error("Error selecting product:", error);
//         toast.error("Error adding product. Please try again.");
//       }
//     },
//     [append]
//   );

//   // const handleBulkProductSelect = React.useCallback(
//   //   (products: ProductWithVariant[]) => {
//   //     try {
//   //       products.forEach((product) => {
//   //         append({
//   //           id: product._id,
//   //           name: product.product_id.title,
//   //           image: product.variant_wise_image?.[0] || "/productPlaceholder.png",
//   //           variation: product.variant_type || "Simple",
//   //           sku: product.SKU,
//   //           available: product.stock || 0,
//   //           adjustmentQuantity: 1,
//   //           adjustmentType: "Addition" as "addition" | "subtraction",
//   //           note: "",
//   //         });
//   //       });
//   //       setShowProductSearch(false);
//   //     } catch (error) {
//   //       console.error("Error selecting bulk products:", error);
//   //       toast.error("Error adding bulk products. Please try again.");
//   //     }
//   //   },
//   //   [append]
//   // );

//   const onSubmit = (data: StockAdjustmentForm) => {
//     const formData = {
//       ...data,
//       date: new Date().toISOString().split("T")[0],
//       addedBy: "Current User", // This would come from auth context
//       items: data.products.length,
//     };

//     console.log("[v0] Stock Adjustment Form Data:", formData);

//     // Here you would typically send the data to your API
//     toast.success("Stock adjustment created successfully!");
//     router.push("/stock-adjustments");
//   };

//   return (
//     <div className="container mx-auto px-4 py-6">
//       <div className="mb-6">
//         <div className="flex items-center justify-between">
//           <div className="flex items-center gap-4">
//             <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
//               Create Adjustment
//             </h1>
//           </div>
//         </div>
//       </div>

//       <Form {...form}>
//         <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
//           {/* Product Search */}
//           <Card className="gradient-card shadow-card border-purple-200 border py-2">
//             <CardHeader className="border-b border-border/50">
//               <CardTitle className="flex items-center gap-3 text-2xl">
//                 <div className="p-2 rounded-lg bg-primary/20">
//                   <Search className="h-6 w-6 text-primary" />
//                 </div>
//                 Search Products
//               </CardTitle>
//             </CardHeader>
//             <CardContent className="p-6">
//               <div className="grid md:grid-cols-2 gap-6">
//                 <div className="space-y-3">
//                   <FormLabel className="text-base font-semibold flex items-center gap-2">
//                     <Package className="h-4 w-4 text-primary" />
//                     Search Product (Single)
//                   </FormLabel>
//                   <Button
//                     type="button"
//                     variant="outline"
//                     className="w-full justify-start h-12 text-left bg-gradient-to-r from-background to-muted/50 border border-purple-200 hover:border-primary/60 hover:bg-primary/5 transition-all duration-300"
//                     onClick={() => {
//                       setSearchMode("single");
//                       setShowProductSearch(true);
//                     }}
//                   >
//                     <Search className="h-5 w-5 mr-3 text-primary" />
//                     <span className="text-muted-foreground">
//                       Click to search products...
//                     </span>
//                   </Button>
//                 </div>
//                 {/* <div className="space-y-3">
//                   <FormLabel className="text-base font-semibold flex items-center gap-2">
//                     <Package className="h-4 w-4 text-primary" />
//                     Search Product (Bulk Variation)
//                   </FormLabel>
//                   <Button
//                     type="button"
//                     variant="outline"
//                     className="w-full justify-start h-12 text-left bg-gradient-to-r from-background to-muted/50 border-2 border-dashed border-primary/30 hover:border-primary/60 hover:bg-primary/5 transition-all duration-300"
//                     onClick={() => {
//                       setSearchMode("bulk");
//                       setShowProductSearch(true);
//                     }}
//                   >
//                     <ShoppingCart className="h-5 w-5 mr-3 text-primary" />
//                     <span className="text-muted-foreground">
//                       Click to select multiple products...
//                     </span>
//                   </Button>
//                 </div> */}
//               </div>
//             </CardContent>
//           </Card>

//           {showProductSearch && (
//             <ProductSearch
//               onSelect={handleProductSelect}
//               // onSelectMultiple={handleBulkProductSelect}
//               onClose={() => setShowProductSearch(false)}
//               // isBulkMode={searchMode === "bulk"}
//             />
//           )}

//           {/* Listed Products */}
//           <Card className="gradient-card shadow-card border border-purple-200 pt-2 pb-0">
//             <CardHeader className="border-b border-border/50">
//               <div className="flex items-center justify-between">
//                 <CardTitle className="flex items-center gap-3 text-2xl">
//                   <div className="p-2 rounded-lg bg-primary/20">
//                     <ShoppingCart className="h-6 w-6 text-primary" />
//                   </div>
//                   Listed Products
//                 </CardTitle>
//                 {fields.length > 0 && (
//                   <Badge
//                     variant="secondary"
//                     className="px-4 py-2 text-sm font-semibold bg-gradient-to-r from-primary to-primary text-white"
//                   >
//                     {fields.length} {fields.length === 1 ? "item" : "items"}
//                   </Badge>
//                 )}
//               </div>
//             </CardHeader>
//             <CardContent className="p-6">
//               <div className="overflow-x-auto">
//                 <Table>
//                   <TableHeader>
//                     <TableRow className="border-2 border-primary/20 bg-white">
//                       <TableHead className="text-left p-4 font-semibold text-foreground">
//                         Name
//                       </TableHead>
//                       <TableHead className="text-left p-4 font-semibold text-foreground">
//                         Image
//                       </TableHead>
//                       <TableHead className="text-left p-4 font-semibold text-foreground">
//                         Variation
//                       </TableHead>
//                       <TableHead className="text-left p-4 font-semibold text-foreground">
//                         SKU
//                       </TableHead>
//                       <TableHead className="text-left p-4 font-semibold text-foreground">
//                         Available
//                       </TableHead>
//                       <TableHead className="text-left p-4 font-semibold text-foreground">
//                         Adjustment Quantity*
//                       </TableHead>
//                       <TableHead className="text-left p-4 font-semibold text-foreground">
//                         Adjustment Type*
//                       </TableHead>
//                       <TableHead className="text-left p-4 font-semibold text-foreground">
//                         Note
//                       </TableHead>
//                       <TableHead className="text-left p-4 font-semibold text-foreground">
//                         Action
//                       </TableHead>
//                     </TableRow>
//                   </TableHeader>
//                   <TableBody>
//                     {fields.length === 0 ? (
//                       <TableRow>
//                         <TableCell colSpan={9} className="text-center py-16">
//                           <div className="flex flex-col items-center justify-center space-y-4">
//                             <div className="p-6 rounded-full bg-gradient-to-br from-primary/20 to-primary/20">
//                               <Package className="h-12 w-12 text-primary" />
//                             </div>
//                             <div className="space-y-2">
//                               <h3 className="text-xl font-semibold text-foreground">
//                                 No products added yet
//                               </h3>
//                               <p className="text-muted-foreground max-w-md">
//                                 Use the search functionality above to find and
//                                 add products to your stock adjustment.
//                               </p>
//                             </div>
//                             <Button
//                               type="button"
//                               onClick={() => setShowProductSearch(true)}
//                               className="gradient-primary text-primary-foreground hover:opacity-90 hover:scale-105 transition-all duration-300 shadow-elevated"
//                             >
//                               <ArrowLeft className="h-4 w-4 mr-2" />
//                               Add Your First Product
//                             </Button>
//                           </div>
//                         </TableCell>
//                       </TableRow>
//                     ) : (
//                       fields.map((field, index) => (
//                         <TableRow
//                           key={field.id}
//                           className="border-b border-border/50 hover:bg-muted/30 transition-colors"
//                         >
//                           <TableCell className="p-4">
//                             <div className="font-medium text-foreground">
//                               {field.name}
//                             </div>
//                           </TableCell>
//                           <TableCell className="p-4">
//                             <div className="relative">
//                               <Image
//                                 src={field.image || "/productPlaceholder.png"}
//                                 alt={field.name || "Product Image"}
//                                 height={60}
//                                 width={60}
//                                 className="w-12 h-12 object-cover rounded-lg shadow-sm border-2 border-primary/20"
//                               />
//                             </div>
//                           </TableCell>
//                           <TableCell className="p-4">
//                             <Badge
//                               variant="outline"
//                               className="bg-gradient-to-r from-primary/10 to-primary/10 border-primary/30"
//                             >
//                               {field.variation || "Simple"}
//                             </Badge>
//                           </TableCell>
//                           <TableCell className="p-4">
//                             <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
//                               {field.sku.length > 10
//                                 ? field.sku.substring(0, 10) + "..."
//                                 : field.sku}
//                             </code>
//                           </TableCell>
//                           <TableCell className="p-4">
//                             <span
//                               className={`font-medium ${
//                                 field.stock! < 0
//                                   ? "text-red-600"
//                                   : "text-green-600"
//                               }`}
//                             >
//                               {field.stock ?? 0}
//                             </span>
//                           </TableCell>
//                           <TableCell className="p-4">
//                             <div className="space-y-1">
//                               <Input
//                                 type="number"
//                                 min="1"
//                                 className="w-24 border-2 focus:border-primary/50 bg-background"
//                                 {...form.register(
//                                   `products.${index}.adjustmentQuantity`,
//                                   {
//                                     valueAsNumber: true,
//                                   }
//                                 )}
//                               />
//                               {form.formState.errors.products?.[index]
//                                 ?.adjustmentQuantity && (
//                                 <p className="text-destructive text-xs font-medium">
//                                   {
//                                     form.formState.errors.products[index]
//                                       ?.adjustmentQuantity?.message
//                                   }
//                                 </p>
//                               )}
//                             </div>
//                           </TableCell>
//                           <TableCell className="p-4">
//                             <Select
//                               onValueChange={(value) =>
//                                 form.setValue(
//                                   `products.${index}.adjustmentType`,
//                                   value as "addition" | "subtraction",
//                                   { shouldValidate: true }
//                                 )
//                               }
//                               defaultValue={field.adjustmentType}
//                             >
//                               <SelectTrigger className="w-32 border-2 focus:border-primary/50 bg-background">
//                                 <SelectValue />
//                               </SelectTrigger>
//                               <SelectContent>
//                                 <SelectItem value="addition">
//                                   Addition
//                                 </SelectItem>
//                                 <SelectItem value="subtraction">
//                                   Subtraction
//                                 </SelectItem>
//                               </SelectContent>
//                             </Select>
//                           </TableCell>
//                           <TableCell className="p-4">
//                             <Input
//                               placeholder="Note"
//                               className="w-32 border-2 focus:border-primary/50 bg-background"
//                               {...form.register(`products.${index}.note`)}
//                             />
//                           </TableCell>
//                           <TableCell className="p-4">
//                             <Button
//                               type="button"
//                               variant="destructive"
//                               size="sm"
//                               onClick={() => remove(index)}
//                               className="hover:scale-105 transition-transform"
//                             >
//                               <Trash2 className="h-4 w-4" />
//                             </Button>
//                           </TableCell>
//                         </TableRow>
//                       ))
//                     )}
//                   </TableBody>
//                 </Table>
//               </div>
//               {form.formState.errors.products?.root && (
//                 <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
//                   <p className="text-destructive font-medium">
//                     {form.formState.errors.products.root.message}
//                   </p>
//                 </div>
//               )}
//             </CardContent>
//           </Card>

//           {/* Note */}
//           <Card className="gradient-card shadow-card border border-purple-200 pt-2">
//             <CardContent className="pt-6">
//               <FormField
//                 control={form.control}
//                 name="note"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-base font-medium">
//                       Note
//                     </FormLabel>
//                     <FormControl>
//                       <Textarea
//                         placeholder="Enter adjustment note..."
//                         className="min-h-24 border-2 focus:border-primary/50 bg-background resize-none"
//                         {...field}
//                       />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />
//             </CardContent>
//           </Card>

//           {/* Submit Button */}
//           <div className="flex justify-start">
//             <Button
//               type="submit"
//               className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-2 shadow-lg"
//             >
//               Submit
//             </Button>
//           </div>

//           <p className="text-sm text-gray-600">
//             <span className="text-red-500">NB:</span> * marked are required
//             field.
//           </p>
//         </form>
//       </Form>
//     </div>
//   );
// }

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

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Create Adjustment
            </h1>
          </div>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Product Search */}
          <Card className="gradient-card shadow-card border-purple-200 border py-2">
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
                  <FormLabel className="text-base font-semibold flex items-center gap-2">
                    <Package className="h-4 w-4 text-primary" />
                    Search Product (Single)
                  </FormLabel>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start h-12 text-left bg-gradient-to-r from-background to-muted/50 border border-purple-200 hover:border-primary/60 hover:bg-primary/5 transition-all duration-300"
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
              </div>
            </CardContent>
          </Card>

          {showProductSearch && (
            <ProductSearch
              onSelect={handleProductSelect}
              onClose={() => setShowProductSearch(false)}
            />
          )}

          {/* Listed Products */}
          <Card className="gradient-card shadow-card border border-purple-200 pt-2 pb-0">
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
                <Table>
                  <TableHeader>
                    <TableRow className="border-2 border-primary/20 bg-white">
                      <TableHead className="text-left p-4 font-semibold text-foreground">
                        Name
                      </TableHead>
                      <TableHead className="text-left p-4 font-semibold text-foreground">
                        Image
                      </TableHead>
                      <TableHead className="text-left p-4 font-semibold text-foreground">
                        Variation
                      </TableHead>
                      <TableHead className="text-left p-4 font-semibold text-foreground">
                        SKU
                      </TableHead>
                      <TableHead className="text-left p-4 font-semibold text-foreground">
                        Available
                      </TableHead>
                      <TableHead className="text-left p-4 font-semibold text-foreground">
                        Adjustment Quantity*
                      </TableHead>
                      <TableHead className="text-left p-4 font-semibold text-foreground">
                        Adjustment Type*
                      </TableHead>
                      <TableHead className="text-left p-4 font-semibold text-foreground">
                        Note
                      </TableHead>
                      <TableHead className="text-left p-4 font-semibold text-foreground">
                        Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fields.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-16">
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
                                add products to your stock adjustment.
                              </p>
                            </div>
                            <Button
                              type="button"
                              onClick={() => setShowProductSearch(true)}
                              className="gradient-primary text-primary-foreground hover:opacity-90 hover:scale-105 transition-all duration-300 shadow-elevated"
                            >
                              <ArrowLeft className="h-4 w-4 mr-2" />
                              Add Your First Product
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      fields.map((field, index) => (
                        <TableRow
                          key={field.id}
                          className="border-b border-border/50 hover:bg-muted/30 transition-colors"
                        >
                          <TableCell className="p-4">
                            <div className="font-medium text-foreground">
                              {field.name}
                            </div>
                          </TableCell>
                          <TableCell className="p-4">
                            <div className="relative">
                              <Image
                                src={field.image || "/productPlaceholder.png"}
                                alt={field.name || "Product Image"}
                                height={60}
                                width={60}
                                className="w-12 h-12 object-cover rounded-lg shadow-sm border-2 border-primary/20"
                              />
                            </div>
                          </TableCell>
                          <TableCell className="p-4">
                            <Badge
                              variant="outline"
                              className="bg-gradient-to-r from-primary/10 to-primary/10 border-primary/30"
                            >
                              {field.variation || "Simple"}
                            </Badge>
                          </TableCell>
                          <TableCell className="p-4">
                            <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                              {field.sku.length > 10
                                ? field.sku.substring(0, 10) + "..."
                                : field.sku}
                            </code>
                          </TableCell>
                          <TableCell className="p-4">
                            <span
                              className={`font-medium ${
                                field.stock! < 0
                                  ? "text-red-600"
                                  : "text-green-600"
                              }`}
                            >
                              {field.stock ?? 0}
                            </span>
                          </TableCell>
                          <TableCell className="p-4">
                            <div className="space-y-1">
                              <Input
                                type="number"
                                min="1"
                                className="w-24 border-2 focus:border-primary/50 bg-background"
                                {...form.register(
                                  `products.${index}.adjustmentQuantity`,
                                  {
                                    valueAsNumber: true,
                                  }
                                )}
                              />
                              {form.formState.errors.products?.[index]
                                ?.adjustmentQuantity && (
                                <p className="text-destructive text-xs font-medium">
                                  {
                                    form.formState.errors.products[index]
                                      ?.adjustmentQuantity?.message
                                  }
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="p-4">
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
                              <SelectTrigger className="w-32 border-2 focus:border-primary/50 bg-background">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="addition">
                                  Addition
                                </SelectItem>
                                <SelectItem value="subtraction">
                                  Subtraction
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="p-4">
                            <Input
                              placeholder="Note"
                              className="w-32 border-2 focus:border-primary/50 bg-background"
                              {...form.register(`products.${index}.note`)}
                            />
                          </TableCell>
                          <TableCell className="p-4">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => remove(index)}
                              className="hover:scale-105 transition-transform"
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
                <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-destructive font-medium">
                    {form.formState.errors.products.root.message}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Note */}
          <Card className="gradient-card shadow-card border border-purple-200 pt-2">
            <CardContent className="pt-6">
              <FormField
                control={form.control}
                name="note"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium">
                      Note
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter adjustment note..."
                        className="min-h-24 border-2 focus:border-primary/50 bg-background resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-start">
            <Button
              type="submit"
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-2 shadow-lg"
              disabled={fields.length === 0 || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <ShoppingCart className="h-5 w-5 mr-2" />
                  Submit Stock Adjustment
                </>
              )}
            </Button>
          </div>

          <p className="text-sm text-gray-600">
            <span className="text-red-500">NB:</span> * marked are required
            field.
          </p>
        </form>
      </Form>
    </div>
  );
}
