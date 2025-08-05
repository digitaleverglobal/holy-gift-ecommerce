"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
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
import productsData from "../data/products.json";
import { toast } from "sonner";
import { RichTextEditor } from "../../categories/components/RichTextEditor";
import { MultiImageUpload } from "./MultiImageUpload";

interface Product {
  _id: string;
  title: string;
  category_id: string;
  attributes: string[];
  brand: string;
  subtitle: string;
  status: string;
  short_description: string;
  long_description: string;
  images: string[];
  slug: string;
  SKU: string;
  regular_price: number;
  special_price: number;
  barcode: number;
  shipping_weight: number;
  created_at: string;
  updated_at: string;
}

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    subtitle: "",
    category_id: "",
    brand: "",
    attributes: [] as string[],
    status: "active",
    short_description: "",
    long_description: "",
    images: [] as string[],
    slug: "",
    SKU: "",
    regular_price: "",
    special_price: "",
    barcode: "",
    shipping_weight: "",
  });

  useEffect(() => {
    const foundProduct = productsData.products.find(
      (p) => p._id === params.id
    ) as Product;
    if (foundProduct) {
      setProduct(foundProduct);
      setFormData({
        title: foundProduct.title,
        subtitle: foundProduct.subtitle,
        category_id: foundProduct.category_id,
        brand: foundProduct.brand,
        attributes: foundProduct.attributes,
        status: foundProduct.status,
        short_description: foundProduct.short_description,
        long_description: foundProduct.long_description,
        images: foundProduct.images,
        slug: foundProduct.slug,
        SKU: foundProduct.SKU,
        regular_price: (foundProduct.regular_price / 100).toString(),
        special_price: foundProduct.special_price
          ? (foundProduct.special_price / 100).toString()
          : "",
        barcode: foundProduct.barcode.toString(),
        shipping_weight: foundProduct.shipping_weight.toString(),
      });
    } else {
      toast.error("Product not found");
      router.push("/products");
    }
  }, [params.id, router]);

  const handleInputChange = (field: string, value: string | string[]) => {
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
        toast.error("Please fill in all required fields");
        return;
      }

      // In a real application, you would send this data to your API
      console.log("Updated product data:", formData);

      toast.success("Product updated successfully");

      router.push(`/products/${params.id}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update product"
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!product) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center space-y-2">
            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">Loading product...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto  space-y-8">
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
          <h1 className="text-3xl font-bold tracking-tight">Edit Product</h1>
          <p className="text-muted-foreground">
            Update product information and settings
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
          <div className="space-y-8">
            {/* Category & Brand */}
            <Card>
              <CardHeader>
                <CardTitle>Organization</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Category *</Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) =>
                      handleInputChange("category_id", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {productsData.categories.map((category) => (
                        <SelectItem key={category._id} value={category._id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Brand *</Label>
                  <Select
                    value={formData.brand}
                    onValueChange={(value) => handleInputChange("brand", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select brand" />
                    </SelectTrigger>
                    <SelectContent>
                      {productsData.brands.map((brand) => (
                        <SelectItem key={brand._id} value={brand._id}>
                          {brand.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) =>
                      handleInputChange("status", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Attributes */}
            <Card>
              <CardHeader>
                <CardTitle>Product Attributes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {productsData.attributes.map((attribute) => (
                  <div key={attribute._id} className="space-y-2">
                    <Label className="text-sm font-medium">
                      {attribute.attribute_name}
                    </Label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id={attribute._id}
                        checked={formData.attributes.includes(attribute._id)}
                        onChange={() => handleAttributeToggle(attribute._id)}
                        className="rounded border-gray-300"
                      />
                      <Label
                        htmlFor={attribute._id}
                        className="text-sm cursor-pointer"
                      >
                        Include {attribute.attribute_name}
                      </Label>
                    </div>
                    {formData.attributes.includes(attribute._id) && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {attribute.items.map((item) => (
                          <Badge
                            key={item._id}
                            variant="outline"
                            className="text-xs"
                          >
                            {item.item_name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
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
                    <Save className="mr-2 h-4 w-4" />
                    {isLoading ? "Updating..." : "Update Product"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full bg-transparent cursor-pointer"
                    asChild
                  >
                    <Link href={`/products/${product._id}`}>Cancel</Link>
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
