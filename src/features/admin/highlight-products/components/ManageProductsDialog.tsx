"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Trash2, Plus, Search } from "lucide-react";
import { HighlightProductType } from "../types";
import {
  getHighlightProducts,
  createHighlightProduct,
  deleteHighlightProduct,
} from "../lib/api/highlightProductService";
import { Skeleton } from "@/components/ui/skeleton";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ManageProductsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  highlightType: HighlightProductType;
}

interface Product {
  _id: string;
  title: string;
  slug: string;
  images: string[];
  regular_price: number;
  special_price?: number;
  status: string;
}

interface HighlightProduct {
  _id: string;
  display_order: number;
  status: string;
  product_id: Product; // This will be populated from the API
}

const formSchema = z.object({
  product_id: z.string().min(1, "Please select a product"),
  display_order: z.number().min(1, "Display order must be at least 1"),
});

type FormValues = z.infer<typeof formSchema>;

export function ManageProductsDialog({
  open,
  onOpenChange,
  highlightType,
}: ManageProductsDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [highlightProducts, setHighlightProducts] = useState<
    HighlightProduct[]
  >([]);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      product_id: "",
      display_order: 1,
    },
  });

  // Fetch highlight products and available products
  useEffect(() => {
    if (open) {
      fetchHighlightProducts();
      fetchAvailableProducts();
    }
  }, [open, highlightType._id]);

  const fetchHighlightProducts = async () => {
    setIsFetching(true);
    try {
      const response = await fetch(
        `/api/admin/highlight-products?highlight_type_id=${highlightType._id}&include_product=true`
      );

      console.log(response, "here the response");
      const result = await response.json();
      console.log("Full API result:", result);

      if (result.success) {
        console.log(
          "Highlight products data:",
          result.data?.highlight_products
        );
        setHighlightProducts(result.data?.highlight_products || []);
      } else {
        console.error("API returned error:", result);
      }
    } catch (error) {
      console.error("Error fetching highlight products:", error);
    } finally {
      setIsFetching(false);
    }
  };

  const fetchAvailableProducts = async () => {
    try {
      const response = await fetch(
        "/api/admin/products?limit=100&status=active"
      );
      const result = await response.json();
      if (result.success) {
        // The API returns products in result.data.products
        console.log("Available products:", result.data?.products);
        setAvailableProducts(result.data?.products || []);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/admin/highlight-products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          highlight_type_id: highlightType._id,
          ...data,
        }),
      });

      const result = await response.json();

      if (!result.success) {
        toast.error(result.message || "Failed to add product");
        return;
      }

      toast.success("Product added successfully");
      form.reset();
      fetchHighlightProducts();
    } catch (error) {
      console.error("Error adding product:", error);
      toast.error("Failed to add product");
    } finally {
      setIsLoading(false);
    }
  };

  const removeProduct = async (productId: string) => {
    try {
      const response = await fetch(
        `/api/admin/highlight-products/${productId}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!result.success) {
        toast.error(result.message || "Failed to remove product");
        return;
      }

      toast.success("Product removed successfully");
      fetchHighlightProducts();
    } catch (error) {
      console.error("Error removing product:", error);
      toast.error("Failed to remove product");
    }
  };

  // Filter available products (exclude already added ones)
  const addedProductIds = highlightProducts
    .filter((hp) => hp.product_id && hp.product_id._id) // Add null check
    .map((hp) => hp.product_id._id);
  const filteredProducts = availableProducts
    .filter(
      (product) =>
        product && product._id && !addedProductIds.includes(product._id)
    )
    .filter(
      (product) =>
        product.title &&
        product.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const getNextDisplayOrder = () => {
    if (highlightProducts.length === 0) return 1;
    const maxOrder = Math.max(
      ...highlightProducts.map((hp) => hp.display_order)
    );
    return maxOrder + 1;
  };

  // Update form when products change
  useEffect(() => {
    form.setValue("display_order", getNextDisplayOrder());
  }, [highlightProducts, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Manage Products - {highlightType.title}</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Maximum {highlightType.max_products} products allowed
          </p>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6">
          {/* Current Products */}
          <div>
            <h3 className="text-lg font-semibold mb-3">
              Current Products ({highlightProducts.length}/
              {highlightType.max_products})
            </h3>
            {isFetching ? (
              // Loading skeleton
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Card key={index}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Skeleton className="h-12 w-12 rounded" />
                          <div className="space-y-1">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-3 w-20" />
                          </div>
                          <Skeleton className="h-6 w-16 rounded-full" />
                        </div>
                        <Skeleton className="h-8 w-8" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : highlightProducts.length > 0 ? (
              <div className="space-y-2">
                {highlightProducts
                  .filter((highlightProduct) => highlightProduct.product_id) // Filter out items without product data
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((highlightProduct) => (
                    <Card key={highlightProduct._id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <img
                              src={
                                (highlightProduct.product_id?.images &&
                                  getFullUrl(
                                    highlightProduct.product_id.images[0]
                                  )) ||
                                "/placeholder-image.png"
                              }
                              alt={
                                highlightProduct.product_id?.title || "Product"
                              }
                              className="w-12 h-12 object-cover rounded"
                            />
                            <div>
                              <h4 className="font-medium">
                                {highlightProduct.product_id?.title ||
                                  "Unknown Product"}
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                ৳
                                {highlightProduct.product_id?.special_price ||
                                  highlightProduct.product_id?.regular_price ||
                                  0}
                              </p>
                            </div>
                            <Badge variant="outline">
                              Order: {highlightProduct.display_order}
                            </Badge>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeProduct(highlightProduct._id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No products added yet.</p>
            )}
          </div>

          {/* Add New Product */}
          {highlightProducts.length < highlightType.max_products && (
            <div>
              <h3 className="text-lg font-semibold mb-3">Add New Product</h3>

              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2">
                      <FormField
                        control={form.control}
                        name="product_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Select Product</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a product" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <div className="p-2">
                                  <div className="relative">
                                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                      placeholder="Search products..."
                                      value={searchTerm}
                                      onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                      }
                                      className="pl-8"
                                    />
                                  </div>
                                </div>
                                {filteredProducts.map((product) => (
                                  <SelectItem
                                    key={product._id}
                                    value={product._id}
                                  >
                                    <div className="flex items-center gap-2">
                                      <img
                                        src={
                                          (product.images &&
                                            getFullUrl(product.images[0])) ||
                                          "/placeholder-image.png"
                                        }
                                        alt={product.title || "Product"}
                                        className="w-8 h-8 object-cover rounded"
                                      />
                                      <div>
                                        <div className="font-medium">
                                          {product.title || "Unknown Product"}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                          ৳
                                          {product.special_price ||
                                            product.regular_price ||
                                            0}
                                        </div>
                                      </div>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="display_order"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Display Order</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              {...field}
                              onChange={(e) =>
                                field.onChange(parseInt(e.target.value) || 1)
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <Button type="submit" disabled={isLoading} className="w-full">
                    <Plus className="mr-2 h-4 w-4" />
                    {isLoading ? "Adding..." : "Add Product"}
                  </Button>
                </form>
              </Form>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
