"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { ArrowLeft, Save, Package } from "lucide-react";

import Link from "next/link";
import { toast } from "sonner";
import { RichTextEditor } from "../../categories/components/RichTextEditor";
import { MultiImageUpload } from "./MultiImageUpload";
import { createProduct, CreateProductData } from "../lib/api/productService";
import { getCategories } from "../../categories/lib/api/categoryService";
import { getBrands } from "../../brands/lib/api/brandService";
import { Category } from "../../categories/lib/api/categoryService";
import { Brand } from "../../brands/lib/api/brandService";

export default function AddProductPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    subtitle: "",
    category_id: "",
    brand: "",
    attributes: [] as string[],
    status: "active" as "active" | "inactive",
    short_description: "",
    long_description: "",
    images: [] as string[],
    slug: "",
    SKU: "",
    regular_price: "",
    special_price: "",
    barcode: "",
    shipping_weight: "",
    type: "single" as "single" | "combo",
    is_landing: false,
  });

  // Fetch categories and brands on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesResponse, brandsResponse] = await Promise.all([
          getCategories(),
          getBrands({ page: 1, limit: 100 })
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

  const handleInputChange = (field: string, value: string | string[] | boolean) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Auto-generate slug from title
    if (field === "title") {
      const slug = value
        .toString()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      setFormData((prev) => ({
        ...prev,
        slug,
      }));
    }
  };

  const handleAttributeToggle = (attributeId: string) => {
    setFormData((prev) => ({
      ...prev,
      attributes: prev.attributes.includes(attributeId)
        ? prev.attributes.filter((id) => id !== attributeId)
        : [...prev.attributes, attributeId],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Validate required fields
      if (
        !formData.title ||
        !formData.category_id ||
        !formData.brand ||
        !formData.regular_price
      ) {
        toast.error("Please fill in all required fields.");
        return;
      }

      // Prepare data for API
      const productData: CreateProductData = {
        title: formData.title,
        subtitle: formData.subtitle || undefined,
        category_id: formData.category_id,
        brand: formData.brand,
        short_description: formData.short_description || undefined,
        long_description: formData.long_description || undefined,
        images: formData.images,
        slug: formData.slug,
        SKU: formData.SKU || undefined,
        regular_price: parseFloat(formData.regular_price) * 100, // Convert to cents
        special_price: formData.special_price ? parseFloat(formData.special_price) * 100 : undefined,
        barcode: formData.barcode ? parseInt(formData.barcode) : undefined,
        shipping_weight: formData.shipping_weight ? parseFloat(formData.shipping_weight) : undefined,
        type: formData.type,
        status: formData.status,
        is_landing: formData.is_landing,
      };

      // Create product via API
      await createProduct(productData);

      toast.success("Product created successfully!");
      
      // Redirect to products list page
      router.push("/admin/product-management/products/all");
    } catch (error) {
      console.error("Error creating product:", error);
      toast.error("Failed to create product. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto space-y-8">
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
          <h1 className="text-3xl font-bold tracking-tight">Add New Product</h1>
          <p className="text-muted-foreground">
            Create a new product for your inventory
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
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
                  <div className="space-y-2">
                    <Label htmlFor="title">Product Title *</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) =>
                        handleInputChange("title", e.target.value)
                      }
                      placeholder="Enter product title"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="subtitle">Subtitle</Label>
                    <Input
                      id="subtitle"
                      value={formData.subtitle}
                      onChange={(e) =>
                        handleInputChange("subtitle", e.target.value)
                      }
                      placeholder="Enter product subtitle"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="short_description">Short Description</Label>
                  <Textarea
                    id="short_description"
                    value={formData.short_description}
                    onChange={(e) =>
                      handleInputChange("short_description", e.target.value)
                    }
                    placeholder="Brief description of the product"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Long Description</Label>
                  <RichTextEditor
                    value={formData.long_description}
                    onChange={(value) =>
                      handleInputChange("long_description", value)
                    }
                    placeholder="Detailed product description with formatting..."
                  />
                </div>
              </CardContent>
            </Card>

            {/* Product Images */}
            <Card>
              <CardHeader>
                <CardTitle>Product Images</CardTitle>
              </CardHeader>
              <CardContent>
                <MultiImageUpload
                  images={formData.images}
                  onChange={(images) => handleInputChange("images", images)}
                  maxImages={6}
                />
              </CardContent>
            </Card>

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>Pricing & Inventory</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="regular_price">Regular Price * ($)</Label>
                    <Input
                      id="regular_price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.regular_price}
                      onChange={(e) =>
                        handleInputChange("regular_price", e.target.value)
                      }
                      placeholder="0.00"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="special_price">Special Price ($)</Label>
                    <Input
                      id="special_price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.special_price}
                      onChange={(e) =>
                        handleInputChange("special_price", e.target.value)
                      }
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="SKU">SKU</Label>
                    <Input
                      id="SKU"
                      value={formData.SKU}
                      onChange={(e) => handleInputChange("SKU", e.target.value)}
                      placeholder="Product SKU"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="barcode">Barcode</Label>
                    <Input
                      id="barcode"
                      type="number"
                      value={formData.barcode}
                      onChange={(e) =>
                        handleInputChange("barcode", e.target.value)
                      }
                      placeholder="Product barcode"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shipping_weight">Weight (g)</Label>
                    <Input
                      id="shipping_weight"
                      type="number"
                      min="0"
                      step="0.1"
                      value={formData.shipping_weight}
                      onChange={(e) =>
                        handleInputChange("shipping_weight", e.target.value)
                      }
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="slug">URL Slug</Label>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e) => handleInputChange("slug", e.target.value)}
                    placeholder="product-url-slug"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-8 ">
            {/* Category & Brand */}
            <Card className="">
              <CardHeader>
                <CardTitle>Organization</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Category *</Label>
                    <Select
                      value={formData.category_id}
                      onValueChange={(value) =>
                        handleInputChange("category_id", value)
                      }
                    >
                      <SelectTrigger className="w-full cursor-pointer">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category._id} value={category._id}>
                            {category.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Brand *</Label>
                    <Select
                      value={formData.brand}
                      onValueChange={(value) =>
                        handleInputChange("brand", value)
                      }
                    >
                      <SelectTrigger className="w-full cursor-pointer">
                        <SelectValue placeholder="Select brand" />
                      </SelectTrigger>
                      <SelectContent>
                        {brands.map((brand) => (
                          <SelectItem key={brand._id} value={brand._id}>
                            {brand.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Product Type</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) =>
                      handleInputChange("type", value as "single" | "combo")
                    }
                  >
                    <SelectTrigger className="w-full cursor-pointer">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single">Single Product</SelectItem>
                      <SelectItem value="combo">Combo Product</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) =>
                      handleInputChange("status", value as "active" | "inactive")
                    }
                  >
                    <SelectTrigger className="w-full cursor-pointer">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="is_landing"
                    checked={formData.is_landing}
                    onChange={(e) => handleInputChange("is_landing", e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <Label htmlFor="is_landing" className="text-sm cursor-pointer">
                    Show on landing page
                  </Label>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    <Save className="mr-2 h-4 w-4" />
                    {isLoading ? "Creating..." : "Create Product"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full bg-transparent"
                    asChild
                  >
                    <Link href="/admin/product-management/products/all">Cancel</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
