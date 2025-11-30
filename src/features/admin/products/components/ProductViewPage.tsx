"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Printer,
  Package,
  Tag,
  DollarSign,
} from "lucide-react";
import productsData from "../data/products.json";
import { toast } from "sonner";
import { getFullUrl } from "@/lib/uploadToCloud";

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

export default function ProductViewPage() {
  const params = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    const foundProduct = productsData.products.find(
      (p) => p._id === params.id
    ) as Product;
    if (foundProduct) {
      setProduct(foundProduct);
    } else {
      toast.error("Product not found.");
      router.push("/products");
    }
  }, [params.id, router]);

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

  // Get category, brand, and attribute names
  const category = productsData.categories.find(
    (c) => c._id === product.category_id
  );
  const brand = productsData.brands.find((b) => b._id === product.brand);
  const productAttributes = productsData.attributes.filter((attr) =>
    product.attributes.includes(attr._id)
  );

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 2,
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="container mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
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
            <h1 className="text-2xl font-semibold tracking-tight">
              {product.title}
            </h1>
            <p className="text-muted-foreground">{product.subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href={`/products/${product._id}/edit`}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
          <Button variant="outline">
            <Printer className="mr-2 h-4 w-4" />
            Print Barcode
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Product Images */}
          <Card>
            <CardContent className="p-6">
              <div className="space-y-4">
                {/* Main Image */}
                <div className="aspect-square rounded-lg overflow-hidden bg-gray-100">
                  <img
                    src={
                      getFullUrl(product.images[selectedImage]) ||
                      "/placeholder.svg"
                    }
                    alt={product.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Thumbnail Images */}
                {product.images.length > 1 && (
                  <div className="grid grid-cols-6 gap-2">
                    {product.images.map((image, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedImage(index)}
                        className={`aspect-square rounded-lg overflow-hidden border-2 ${
                          selectedImage === index
                            ? "border-primary"
                            : "border-border"
                        }`}
                      >
                        <img
                          src={getFullUrl(image) || "/placeholder.svg"}
                          alt={`${product.title} ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Product Description */}
          <Card>
            <CardHeader>
              <CardTitle>Product Description</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Short Description</h4>
                <p className="text-muted-foreground">
                  {product.short_description}
                </p>
              </div>
              <Separator />
              <div>
                <h4 className="font-medium mb-2">Detailed Description</h4>
                <div
                  className="prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: product.long_description }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Product Attributes */}
          {productAttributes.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Product Attributes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {productAttributes.map((attribute) => (
                  <div key={attribute._id} className="space-y-2">
                    <h4 className="font-medium">{attribute.attribute_name}</h4>
                    <div className="flex flex-wrap gap-2">
                      {attribute.items.map((item) => (
                        <Badge key={item._id} variant="outline">
                          {item.item_name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Product Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Product Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Status</span>
                <Badge
                  variant={
                    product.status === "active" ? "default" : "secondary"
                  }
                >
                  {product.status}
                </Badge>
              </div>
              <Button
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => {
                  toast.success(
                    `Product status changed to ${
                      product.status === "active" ? "inactive" : "active"
                    }.`
                  );
                }}
              >
                {product.status === "active" ? (
                  <>
                    <ToggleLeft className="mr-2 h-4 w-4" />
                    Deactivate
                  </>
                ) : (
                  <>
                    <ToggleRight className="mr-2 h-4 w-4" />
                    Activate
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Product Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5" />
                Product Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">SKU</span>
                  <span className="text-sm font-medium">{product.SKU}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Barcode</span>
                  <span className="text-sm font-medium">{product.barcode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">
                    Category
                  </span>
                  <Badge variant="outline">{category?.name}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Brand</span>
                  <span className="text-sm font-medium">{brand?.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Weight</span>
                  <span className="text-sm font-medium">
                    {product.shipping_weight}g
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pricing */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Pricing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">
                    Regular Price
                  </span>
                  <span className="text-lg font-bold">
                    {formatPrice(product.regular_price)}
                  </span>
                </div>
                {product.special_price &&
                  product.special_price < product.regular_price && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Special Price
                      </span>
                      <span className="text-lg font-bold text-green-600">
                        {formatPrice(product.special_price)}
                      </span>
                    </div>
                  )}
                {product.special_price &&
                  product.special_price < product.regular_price && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Discount
                      </span>
                      <span className="text-sm font-medium text-red-600">
                        -
                        {Math.round(
                          ((product.regular_price - product.special_price) /
                            product.regular_price) *
                            100
                        )}
                        %
                      </span>
                    </div>
                  )}
              </div>
            </CardContent>
          </Card>

          {/* Timestamps */}
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Created</span>
                <span className="text-sm font-medium">
                  {formatDate(product.created_at)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Updated</span>
                <span className="text-sm font-medium">
                  {formatDate(product.updated_at)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-2">
                <Button className="w-full" asChild>
                  <Link href={`/products/${product._id}/edit`}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Product
                  </Link>
                </Button>
                <Button variant="outline" className="w-full bg-transparent">
                  <Printer className="mr-2 h-4 w-4" />
                  Print Barcode
                </Button>
                <Button variant="destructive" className="w-full">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Product
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
