"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
import { ArrowLeft, Save, Package, Loader2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { RichTextEditor } from "../../categories/components/RichTextEditor";
import { MultiImageUpload } from "./MultiImageUpload";
import ProductVariantsManager from "./ProductVariantsManager";
import ProductSelector from "./ProductSelector";
import { createProduct, createComboProduct } from "../lib/api/productService";
import { CreateProductData } from "../types/products.types";
import { getCategories } from "../../categories/lib/api/categoryService";
import { getBrands } from "../../brands/lib/api/brandService";
import { Category } from "../../categories/lib/api/categoryService";
import { Brand } from "../../brands/types/brands.types";
import {
  Attribute,
  AttributeItem,
} from "../../attributes/types/attribute.types";
import { ProductValidation } from "../validation/product.validation";

type ProductInput = z.infer<typeof ProductValidation.productValidationSchema>;

interface AddProductPageProps {
  attributes: Attribute[];
  attributeItems: AttributeItem[];
}

export default function AddProductPage({
  attributes,
  attributeItems,
}: AddProductPageProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  const [step, setStep] = useState<"product" | "variants">("product");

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

  // Fetch categories and brands on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesResponse, brandsResponse] = await Promise.all([
          getCategories(),
          getBrands({ page: 1, limit: 100 }),
        ]);
        setCategories(categoriesResponse.data.categories || []);
        setBrands(brandsResponse.data.brands || []);
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to load categories and brands");
      }
    };
    fetchData();
  }, []);

  const handleSubmit = async (data: ProductInput) => {
    setIsLoading(true);

    try {
      // Prepare data for API
      const productData: CreateProductData = {
        title: data.title,
        subtitle: data.subtitle || undefined,
        category_id: data.category_id,
        brand: data.brand || undefined,
        short_description: data.short_description || undefined,
        long_description: data.long_description || undefined,
        images: data.images,
        slug: data.slug,
        SKU: data.SKU || undefined,
        regular_price: parseFloat(data.regular_price) * 100, // Convert to cents
        special_price: data.special_price
          ? parseFloat(data.special_price) * 100
          : undefined,
        barcode: data.barcode ? parseInt(data.barcode) : undefined,
        shipping_weight: data.shipping_weight
          ? parseFloat(data.shipping_weight)
          : undefined,
        type: data.type,
        status: data.status,
        is_landing: data.is_landing,
      };

      let response;

      // Check if it's a combo product and has combo items
      if (data.type === "combo") {
        if (!data.combo_items || data.combo_items.length === 0) {
          toast.error("Please select at least one product for the combo");
          return;
        }

        // Use the combo creation endpoint
        response = await createComboProduct({
          ...productData,
          combo_items: data.combo_items,
        });
      } else {
        // Create regular single product
        response = await createProduct(productData);
      }

      toast.success(
        `${
          data.type === "combo" ? "Combo product" : "Product"
        } created successfully!`
      );

      // Set the created product ID and move to variants step
      setCreatedProductId(response.data._id);
      setStep("variants");
    } catch (error) {
      console.error("Error creating product:", error);
      toast.error("Failed to create product. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinish = () => {
    router.push("/admin/product-management/products/all");
  };

  if (step === "variants") {
    return (
      <div className="container mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setStep("product")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Product
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Add Product Variants</h1>
            <p className="text-muted-foreground">
              Add variants for your product with different attributes
            </p>
          </div>
        </div>

        {/* Variants Manager */}
        <ProductVariantsManager
          productId={createdProductId || undefined}
          attributes={attributes}
          attributeItems={attributeItems}
          onVariantsChange={(variants) => {
            // Optional: Handle variants change
          }}
        />

        {/* Navigation */}
        <div className="flex justify-between">
          <Button variant="outline" onClick={() => setStep("product")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Product
          </Button>
          <Button onClick={handleFinish}>Finish & Go to Products</Button>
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
          <Link href="/admin/product-management/products/all">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">
            {createdProductId
              ? "Product Created Successfully"
              : `Add New ${watchType === "combo" ? "Combo " : ""}Product`}
          </h1>
          <p className="text-muted-foreground">
            {createdProductId
              ? "Your product has been created. You can now add variants or finish."
              : watchType === "combo"
              ? "Create a new combo product by bundling multiple products together"
              : "Create a new product for your inventory"}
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
                              excludeId={createdProductId || undefined}
                            />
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
                              min="0"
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
                              min="0"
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
                          <FormLabel>Barcode</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="Product barcode"
                              {...field}
                            />
                          </FormControl>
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
                            <Input
                              type="number"
                              min="0"
                              step="0.1"
                              placeholder="0"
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
                            {categories.map((category) => (
                              <SelectItem
                                key={category._id}
                                value={category._id}
                              >
                                {category.title}
                              </SelectItem>
                            ))}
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
                            {brands.map((brand) => (
                              <SelectItem key={brand._id} value={brand._id}>
                                {brand.title}
                              </SelectItem>
                            ))}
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
                    {!createdProductId ? (
                      <>
                        <Button
                          type="submit"
                          className="w-full"
                          disabled={isLoading}
                        >
                          {isLoading && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          )}
                          <Save className="mr-2 h-4 w-4" />
                          {isLoading
                            ? "Creating..."
                            : `Create ${
                                watchType === "combo" ? "Combo " : ""
                              }Product`}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          asChild
                        >
                          <Link href="/admin/product-management/products/all">
                            Cancel
                          </Link>
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          className="w-full"
                          onClick={() => setStep("variants")}
                        >
                          <Package className="mr-2 h-4 w-4" />
                          Add Variants
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          onClick={handleFinish}
                        >
                          Finish & Go to Products
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
