"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Printer,
  Package,
  Tag,
  DollarSign,
  X,
} from "lucide-react";
import { Product } from "../lib/api/productService";

interface ProductDetailsModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleStatus: (product: Product) => void;
  onDelete: (productId: string) => void;
  onPrintBarcode: (product: Product) => void;
  onEdit: (product: Product) => void;
}

export function ProductDetailsModal({
  product,
  open,
  onOpenChange,
  onToggleStatus,
  onDelete,
  onPrintBarcode,
  onEdit,
}: ProductDetailsModalProps) {
  const [selectedImage, setSelectedImage] = useState(0);

  if (!product) return null;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(price / 100);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-8xl lg:min-w-5xl xl:min-w-6xl 2xl:min-w-7xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            Product Details
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left Column - Images & Basic Info */}
          <div className="space-y-6">
            {/* Product Images */}
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {/* Main Image */}
                  <div className="aspect-square rounded-lg overflow-hidden bg-muted">
                    <img
                      src={product.images[selectedImage] || "/placeholder.svg"}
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
                          className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                            selectedImage === index
                              ? "border-primary"
                              : "border-border hover:border-muted-foreground"
                          }`}
                        >
                          <img
                            src={image || "/placeholder.svg"}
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

            {/* Product Status & Actions */}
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
                  className="w-full"
                  onClick={() => onToggleStatus(product)}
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
          </div>

          {/* Right Column - Details */}
          <div className="space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tag className="h-5 w-5" />
                  Product Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="text-xl font-semibold mb-2">
                    {product.title}
                  </h3>
                  {product.subtitle && (
                    <p className="text-muted-foreground mb-4">
                      {product.subtitle}
                    </p>
                  )}
                  {product.short_description && (
                    <p className="text-foreground">
                      {product.short_description}
                    </p>
                  )}
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">SKU:</span>
                    <span className="ml-2 font-medium">{product.SKU}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Type:</span>
                    <Badge variant="outline" className="ml-2 capitalize">
                      {product.type}
                    </Badge>
                  </div>
                  {product.barcode && (
                    <div>
                      <span className="text-muted-foreground">Barcode:</span>
                      <span className="ml-2 font-medium">
                        {product.barcode}
                      </span>
                    </div>
                  )}
                  {product.shipping_weight && (
                    <div>
                      <span className="text-muted-foreground">Weight:</span>
                      <span className="ml-2 font-medium">
                        {product.shipping_weight}g
                      </span>
                    </div>
                  )}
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
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Regular Price</span>
                    <span className="text-2xl font-bold">
                      {formatPrice(product.regular_price)}
                    </span>
                  </div>

                  {product.special_price &&
                    product.special_price < product.regular_price && (
                      <>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">
                            Special Price
                          </span>
                          <span className="text-xl font-bold text-primary">
                            {formatPrice(product.special_price)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">
                            Discount
                          </span>
                          <span className="text-sm font-medium text-destructive">
                            -
                            {Math.round(
                              ((product.regular_price - product.special_price) /
                                product.regular_price) *
                                100
                            )}
                            %
                          </span>
                        </div>
                      </>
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

            {/* Action Buttons */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-3">
                  <Button
                    className="w-full"
                    onClick={() => {
                      onEdit(product);
                      onOpenChange(false);
                    }}
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Product
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => onPrintBarcode(product)}
                  >
                    <Printer className="mr-2 h-4 w-4" />
                    Print Barcode
                  </Button>
                  <Button
                    variant="destructive"
                    className="w-full"
                    onClick={() => onDelete(product._id)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Product
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
