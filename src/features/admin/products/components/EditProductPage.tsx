"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Save, Package, Loader2, BarChart3 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import JsBarcode from "jsbarcode";
import { RichTextEditor } from "../../categories/components/RichTextEditor";
import { MultiImageUpload } from "./MultiImageUpload";
import ProductVariantsManager from "./ProductVariantsManager";
import ProductSelector from "./ProductSelector";
import {
  getProduct,
  updateProduct,
  getProductCombos,
  createComboItem,
  deleteComboItem,
} from "../lib/api/productService";
import { Product } from "../types/products.types";
import {
  getCategories,
  Category,
} from "../../categories/lib/api/categoryService";
import { getBrands } from "../../brands/lib/api/brandService";
import { Brand } from "../../brands/types/brands.types";
import {
  Attribute,
  AttributeItem,
} from "../../attributes/types/attribute.types";
import { ProductValidation } from "../validation/product.validation";

type ProductInput = z.infer<typeof ProductValidation.productValidationSchema>;

interface EditProductPageProps {
  attributes: Attribute[];
  attributeItems: AttributeItem[];
}

export default function EditProductPage({
  attributes,
  attributeItems,
}: EditProductPageProps) {
  const params = useParams();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [comboItems, setComboItems] = useState<{ product_id: string }[]>([]);
  const [loadingComboItems, setLoadingComboItems] = useState(false);
  const [barcodeValue, setBarcodeValue] = useState("");
  const barcodeCanvasRef = useRef<HTMLCanvasElement>(null);

  const form = useForm<ProductInput>({
    resolver: zodResolver(ProductValidation.productValidationSchema),
    defaultValues: {
      title: "",
      subtitle: "",
      category_id: "",
      brand: "",
      status: "active",
      short_description: "",
      long_description: "",
      images: [],
      slug: "",
      SKU: "",
      regular_price: "",
      special_price: "",
      barcode: "",
      shipping_weight: "",
      type: "single",
      is_landing: false,
      combo_items: [],
    },
  });

  const watchTitle = form.watch("title");
  const watchType = form.watch("type");

  // Auto-generate slug from title
  useEffect(() => {
    if (watchTitle && !form.formState.dirtyFields.slug) {
      const slug = watchTitle
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      form.setValue("slug", slug);
    }
  }, [watchTitle, form]);

  // Generate barcode based on title and current timestamp
  const generateBarcode = () => {
    const timestamp = Date.now().toString();
    const titlePart = watchTitle
      .replace(/[^a-zA-Z0-9]/g, "")
      .substring(0, 6)
      .toUpperCase();
    const randomPart = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0");
    const generatedBarcode = `${titlePart}${timestamp.substring(
      -6
    )}${randomPart}`;

    form.setValue("barcode", generatedBarcode);
    setBarcodeValue(generatedBarcode);
    return generatedBarcode;
  };

  // Watch barcode field changes and update barcode preview
  const watchBarcode = form.watch("barcode");
  useEffect(() => {
    if (watchBarcode && barcodeCanvasRef.current) {
      try {
        JsBarcode(barcodeCanvasRef.current, watchBarcode, {
          format: "CODE128",
          width: 2,
          height: 50,
          displayValue: true,
          fontSize: 12,
          textMargin: 2,
          background: "#ffffff",
          lineColor: "#000000",
        });
        setBarcodeValue(watchBarcode);
      } catch (error) {
        console.error("Error generating barcode:", error);
        // Clear canvas if barcode is invalid
        const canvas = barcodeCanvasRef.current;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    }
  }, [watchBarcode]);

  // Fetch combo items if product is a combo type
  const fetchComboItems = async (
    productId: string
  ): Promise<{ product_id: string }[]> => {
    if (!productId) return [];

    setLoadingComboItems(true);
    try {
      const response = await getProductCombos(productId);
      const items = response.data.combo_items || [];
      const comboItemsData = items.map((item: any) => ({
        product_id: item.product_id._id || item.product_id,
      }));
      setComboItems(comboItemsData);
      return comboItemsData;
    } catch (error) {
      console.error("Error fetching combo items:", error);
      return [];
    } finally {
      setLoadingComboItems(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!params.id) return;

        // Fetch product, categories, and brands in parallel
        const [productResponse, categoriesResponse, brandsResponse] =
          await Promise.all([
            getProduct(params.id as string),
            getCategories(),
            getBrands(),
          ]);

        const foundProduct = productResponse.data;
        const categoriesData = categoriesResponse.data.categories || [];
        const brandsData = brandsResponse.data.brands || [];

        if (foundProduct) {
          setProduct(foundProduct);
          setCategories(categoriesData);
          setBrands(brandsData);

          // Fetch combo items if it's a combo product
          let fetchedComboItems: { product_id: string }[] = [];
          if (foundProduct.type === "combo") {
            fetchedComboItems = await fetchComboItems(foundProduct._id);
          }

          // Update form with product data
          form.reset({
            title: foundProduct.title,
            subtitle: foundProduct.subtitle || "",
            category_id:
              typeof foundProduct.category_id === "object" &&
              foundProduct.category_id !== null
                ? foundProduct.category_id._id
                : foundProduct.category_id || "",
            brand:
              typeof foundProduct.brand === "object" &&
              foundProduct.brand !== null
                ? foundProduct.brand._id
                : foundProduct.brand || "",
            status: foundProduct.status,
            short_description: foundProduct.short_description || "",
            long_description: foundProduct.long_description || "",
            images: foundProduct.images,
            slug: foundProduct.slug,
            SKU: foundProduct.SKU,
            regular_price: (foundProduct.regular_price / 100).toString(),
            special_price: foundProduct.special_price
              ? (foundProduct.special_price / 100).toString()
              : "",
            barcode: foundProduct.barcode?.toString() || "",
            shipping_weight: foundProduct.shipping_weight?.toString() || "",
            type: foundProduct.type || "single",
            is_landing: foundProduct.is_landing || false,
            combo_items: fetchedComboItems,
          });
        } else {
          toast.error("Product not found");
          router.push("/admin/product-management/products/all");
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to load data");
        router.push("/admin/product-management/products/all");
      }
    };

    fetchData();
  }, [params.id, router, form]);

  // Helper function to update combo items
  const updateComboItems = async (data: ProductInput, productId: string) => {
    try {
      // Get current combo items
      const currentResponse = await getProductCombos(productId);
      const currentComboItems = currentResponse.data.combo_items || [];

      // Get new combo items from form
      const newComboItems = data.combo_items || [];

      // Get current product IDs
      const currentProductIds = currentComboItems.map(
        (item: any) => item.product_id._id || item.product_id
      );

      // Get new product IDs
      const newProductIds = newComboItems.map((item) => item.product_id);

      // Find items to remove (in current but not in new)
      const itemsToRemove = currentComboItems.filter((item: any) => {
        const productIdStr = item.product_id._id || item.product_id;
        return !newProductIds.includes(productIdStr);
      });

      // Find items to add (in new but not in current)
      const itemsToAdd = newProductIds.filter(
        (productId) => !currentProductIds.includes(productId)
      );

      // Remove items
      for (const item of itemsToRemove) {
        try {
          await deleteComboItem(item._id);
        } catch (error) {
          console.error(`Failed to delete combo item ${item._id}:`, error);
        }
      }

      // Add new items
      for (const productIdToAdd of itemsToAdd) {
        try {
          await createComboItem({
            combo_product_id: productId, // The current product is the combo
            product_id: productIdToAdd, // The product to add to the combo
          });
        } catch (error) {
          console.error(
            `Failed to create combo item for product ${productIdToAdd}:`,
            error
          );
        }
      }
    } catch (error) {
      console.error("Error updating combo items:", error);
      // Don't throw here, let the main update succeed
      toast.error("Failed to update some combo items");
    }
  };

  const handleSubmit = async (data: ProductInput) => {
    setIsLoading(true);

    try {
      // Prepare data for API
      const updateData = {
        title: data.title,
        category_id: data.category_id,
        brand: data.brand || undefined,
        subtitle: data.subtitle || undefined,
        short_description: data.short_description || undefined,
        long_description: data.long_description || undefined,
        images: data.images,
        slug: data.slug,
        SKU: data.SKU || undefined,
        regular_price: Math.round(parseFloat(data.regular_price) * 100),
        special_price: data.special_price
          ? Math.round(parseFloat(data.special_price) * 100)
          : undefined,
        barcode: data.barcode || undefined,
        shipping_weight: data.shipping_weight
          ? parseFloat(data.shipping_weight)
          : undefined,
        status: data.status,
        type: data.type,
        is_landing: data.is_landing,
      };

      // Update product via API
      await updateProduct(params.id as string, updateData);

      // Handle combo items updates if this is a combo product
      if (data.type === "combo" && product) {
        await updateComboItems(data, product._id);
      }

      toast.success("Product updated successfully");

      router.push(`/admin/product-management/products/all`);
    } catch (error) {
      console.error("Error updating product:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to update product"
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!product || categories.length === 0 || brands.length === 0) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center space-y-2">
            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">Loading product data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          asChild
          className="cursor-pointer"
        >
          <Link href={`/admin/product-management/products/all`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Edit Product
          </h1>
          <p className="text-muted-foreground">
            Update product information and settings
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Basic Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product Title *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter product title"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="subtitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Subtitle</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter product subtitle"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="short_description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Short Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Brief description of the product"
                            rows={3}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="long_description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Long Description</FormLabel>
                        <FormControl>
                          <RichTextEditor
                            value={field.value || ""}
                            onChange={field.onChange}
                            placeholder="Detailed product description with formatting..."
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Product Images */}
              <Card>
                <CardHeader>
                  <CardTitle>Product Images</CardTitle>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="images"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <MultiImageUpload
                            images={field.value}
                            onChange={field.onChange}
                            maxImages={6}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Combo Products Selection */}
              {watchType === "combo" && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="h-5 w-5" />
                      Combo Products
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Select the products that will be included in this combo
                      package. Only active single products can be added to
                      combos.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <FormField
                      control={form.control}
                      name="combo_items"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            {loadingComboItems ? (
                              <div className="flex items-center justify-center py-8">
                                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                                <span className="text-sm">
                                  Loading combo items...
                                </span>
                              </div>
                            ) : (
                              <ProductSelector
                                selectedProducts={
                                  field.value?.map((item) => item.product_id) ||
                                  []
                                }
                                onSelectionChange={(productIds) => {
                                  field.onChange(
                                    productIds.map((id) => ({ product_id: id }))
                                  );
                                }}
                                excludeId={product?._id}
                              />
                            )}
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Pricing */}
              <Card>
                <CardHeader>
                  <CardTitle>Pricing & Inventory</CardTitle>
                  {watchType === "combo" && (
                    <p className="text-sm text-muted-foreground">
                      Set the combo price. This will be the total price for all
                      included products.
                    </p>
                  )}
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="regular_price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Regular Price * ($)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="special_price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Special Price ($)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="SKU"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>SKU</FormLabel>
                          <FormControl>
                            <Input placeholder="Product SKU" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="barcode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <BarChart3 className="h-4 w-4" />
                            Barcode
                          </FormLabel>
                          <div className="space-y-3">
                            <div className="flex gap-2">
                              <Input
                                type="text"
                                placeholder="Enter barcode or generate one"
                                className="font-mono"
                                {...field}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={barcodeValue ? true : false}
                                onClick={generateBarcode}
                                className="whitespace-nowrap"
                              >
                                Generate
                              </Button>
                            </div>
                            {field.value && (
                              <div className="p-2 bg-white rounded border">
                                <canvas
                                  ref={barcodeCanvasRef}
                                  className="max-w-full"
                                />
                              </div>
                            )}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="shipping_weight"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Weight (g)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="0" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="slug"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>URL Slug</FormLabel>
                        <FormControl>
                          <Input placeholder="product-url-slug" {...field} />
                        </FormControl>
                        <FormDescription>
                          Auto-generated from title but can be edited
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Category & Brand */}
              <Card>
                <CardHeader>
                  <CardTitle>Organization</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="category_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category *</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="cursor-pointer w-full">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.length > 0 ? (
                              categories.map((category) => (
                                <SelectItem
                                  key={category._id}
                                  value={category._id}
                                >
                                  {category.title}
                                </SelectItem>
                              ))
                            ) : (
                              <SelectItem value="" disabled>
                                No categories available
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="brand"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Brand *</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="cursor-pointer w-full">
                              <SelectValue placeholder="Select brand" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {brands.length > 0 ? (
                              brands.map((brand) => (
                                <SelectItem key={brand._id} value={brand._id}>
                                  {brand.title}
                                </SelectItem>
                              ))
                            ) : (
                              <SelectItem value="" disabled>
                                No brands available
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product Type</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="cursor-pointer w-full">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="single">
                              Single Product
                            </SelectItem>
                            <SelectItem value="combo">Combo Product</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          {field.value === "combo"
                            ? "A combo product contains multiple single products bundled together"
                            : "A single standalone product"}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="cursor-pointer w-full">
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="is_landing"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="cursor-pointer">
                            Show on landing page
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Actions */}
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <Button
                      type="submit"
                      className="w-full cursor-pointer"
                      disabled={isLoading}
                    >
                      {isLoading && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      <Save className="mr-2 h-4 w-4" />
                      {isLoading ? "Updating..." : "Update Product"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full cursor-pointer"
                      asChild
                    >
                      <Link href="/admin/product-management/products/all">
                        Cancel
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </Form>

      {/* Product Variants Management */}
      {product && (
        <ProductVariantsManager
          productId={product._id}
          attributes={attributes}
          attributeItems={attributeItems}
          onVariantsChange={(variants) => {
            // Optional: Handle variants change
          }}
        />
      )}
    </div>
  );
}
