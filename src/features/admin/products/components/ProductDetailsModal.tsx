"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  ImageIcon,
  Info,
  Layers,
  BarChart3,
  Calendar,
  ShoppingCart,
  Star,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Product } from "../types/products.types";
import type {
  VariantWithAttributes,
  ComboProduct,
} from "./ProductDetailsModalServer";
import { BarcodeGeneratorModalEnhanced } from "./BarcodeGeneratorModalEnhanced";
import { getFullUrl } from "@/lib/uploadToCloud";

// Helper functions
const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
};

interface ProductDetailsModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleStatus: (product: Product) => void;
  onDelete: (productId: string) => void;
  onPrintBarcode: (product: Product) => void;
  onEdit: (product: Product) => void;
  variants: VariantWithAttributes[];
  comboProducts: ComboProduct[];
  variantsError: string | null;
  comboError: string | null;
}

export function ProductDetailsModal({
  product,
  open,
  onOpenChange,
  onToggleStatus,
  onDelete,
  onPrintBarcode: _onPrintBarcode,
  onEdit,
  variants,
  comboProducts,
  variantsError,
  comboError,
}: ProductDetailsModalProps) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] =
    useState<VariantWithAttributes | null>(null);
  const [selectedVariantImage, setSelectedVariantImage] = useState(0);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [showImageViewer, setShowImageViewer] = useState(false);

  // Auto-select first variant when variants are loaded
  if (variants.length > 0 && !selectedVariant) {
    setSelectedVariant(variants[0]);
  }

  console.log("Variants:", variants);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
      .format(price)
      .replace("BDT", "৳");
  };

  if (!product) return null;

  return (
    <>
      {/* Image Viewer Dialog (top-level to avoid clipping inside main dialog) */}
      <Dialog open={showImageViewer} onOpenChange={setShowImageViewer}>
        <DialogContent className="max-w-6xl w-full bg-black/90 p-4">
          <div className="relative flex items-center justify-center">
            <button
              className="absolute left-2 top-2 text-white"
              onClick={() => setShowImageViewer(false)}
              aria-label="Close"
            >
              <X className="h-6 w-6" />
            </button>

            <button
              className="absolute left-4 text-white bg-black/30 rounded-full p-2"
              onClick={() => {
                if (!product?.images) return;
                setSelectedImage(
                  (s) => (s - 1 + product.images.length) % product.images.length
                );
              }}
              aria-label="Previous"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <div className="max-h-[80vh] max-w-full flex items-center justify-center">
              <img
                src={
                  getFullUrl(product.images?.[selectedImage]) ||
                  "/placeholder.svg"
                }
                alt={`Full size image ${selectedImage + 1}`}
                className="max-h-[80vh] max-w-full object-contain"
              />
            </div>

            <button
              className="absolute right-4 text-white bg-black/30 rounded-full p-2"
              onClick={() => {
                if (!product?.images) return;
                setSelectedImage((s) => (s + 1) % product.images.length);
              }}
              aria-label="Next"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[95vw] sm:w-[90vw] md:w-[85vw] lg:w-[80vw] xl:w-[75vw] 2xl:max-w-[1600px] h-[85vh] max-h-[85vh] flex flex-col p-0">
          <DialogHeader className="px-4 sm:px-6 py-3 sm:py-4 border-b shrink-0">
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Package className="h-5 w-5" />
              Product Details
              <Badge
                variant={product.status === "active" ? "default" : "secondary"}
                className="text-xs"
              >
                {product.status || "Unknown"}
              </Badge>
            </DialogTitle>
          </DialogHeader>

          <Tabs
            defaultValue="overview"
            className="flex flex-col flex-1 min-h-0"
          >
            <div className="overflow-x-auto shrink-0 px-4 sm:px-6 mt-1 sm:mt-1">
              <TabsList
                className={`inline-flex w-auto min-w-full ${
                  product.type === "combo" ? "" : ""
                }`}
              >
                <TabsTrigger
                  value="overview"
                  className="flex items-center gap-2 whitespace-nowrap"
                >
                  <Info className="h-4 w-4" />
                  Overview
                </TabsTrigger>
                <TabsTrigger
                  value="variants"
                  className="flex items-center gap-2 whitespace-nowrap"
                >
                  <Layers className="h-4 w-4" />
                  Variants ({variants.length})
                </TabsTrigger>
                {product.type === "combo" && (
                  <TabsTrigger
                    value="combos"
                    className="flex items-center gap-2 whitespace-nowrap"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    Combo ({comboProducts.length})
                  </TabsTrigger>
                )}
                <TabsTrigger
                  value="details"
                  className="flex items-center gap-2 whitespace-nowrap"
                >
                  <BarChart3 className="h-4 w-4" />
                  Details
                </TabsTrigger>
                <TabsTrigger
                  value="media"
                  className="flex items-center gap-2 whitespace-nowrap"
                >
                  <ImageIcon className="h-4 w-4" />
                  Media
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Overview Tab */}
            <TabsContent
              value="overview"
              className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4"
            >
              <div className="grid gap-4 lg:grid-cols-2">
                {/* Left Column - Main Product Info */}
                <div className="space-y-4">
                  {/* Product Images */}
                  <Card className="gap-0 py-0">
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        {/* Main Image */}
                        <div className="aspect-square rounded-lg overflow-hidden bg-muted">
                          <img
                            src={
                              getFullUrl(product.images?.[selectedImage]) ||
                              "/placeholder.svg"
                            }
                            alt={`${product.title || "Product"} - Main Image`}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* Thumbnail Images */}
                        {product.images && product.images.length > 1 && (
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
                                  src={getFullUrl(image) || "/placeholder.svg"}
                                  alt={`${product.title || "Product"} ${
                                    index + 1
                                  }`}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* image viewer moved to top-level to avoid clipping */}

                  {/* Product Information */}
                  <Card className="gap-0 py-0">
                    <CardHeader className="py-3 px-4">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Tag className="h-4 w-4" />
                        Product Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-4 space-y-3">
                      <div>
                        <h3 className="text-lg font-semibold mb-1">
                          {product.title || "Untitled Product"}
                        </h3>
                        {product.subtitle && (
                          <p className="text-sm text-muted-foreground mb-2">
                            {product.subtitle}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Type:</span>
                          <Badge variant="outline" className="ml-2 capitalize">
                            {product.type || "Unknown"}
                          </Badge>
                        </div>
                        <div>
                          <span className="text-muted-foreground">
                            Category:
                          </span>
                          <span className="ml-2 font-medium">
                            {typeof product.category_id === "object" &&
                            product.category_id?.title
                              ? product.category_id.title
                              : typeof product.category_id === "string"
                              ? product.category_id
                              : "N/A"}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Brand:</span>
                          <span className="ml-2 font-medium">
                            {typeof product.brand === "object" &&
                            product.brand?.title
                              ? product.brand.title
                              : typeof product.brand === "string"
                              ? product.brand
                              : "N/A"}
                          </span>
                        </div>
                        {product.barcode && (
                          <div className="col-span-2">
                            <span className="text-muted-foreground">
                              Barcode:
                            </span>
                            <span className="ml-2 font-mono">
                              {product.barcode}
                            </span>
                          </div>
                        )}
                      </div>

                      {product.short_description && (
                        <>
                          <Separator />
                          <div>
                            <h4 className="font-medium mb-2">
                              Short Description
                            </h4>
                            <p className="text-sm text-muted-foreground">
                              {product.short_description}
                            </p>
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column - Pricing & Actions */}
                <div className="space-y-4">
                  {/* Pricing */}
                  <Card className="gap-0 py-0">
                    <CardHeader className="py-3 px-4">
                      <CardTitle className="text-base flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Pricing Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-4 space-y-3">
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">
                            Regular Price
                          </span>
                          <span className="text-xl font-bold text-green-600">
                            {formatPrice(product.regular_price || 0)}
                          </span>
                        </div>

                        {product.special_price &&
                          product.special_price <
                            (product.regular_price || 0) && (
                            <>
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">
                                  Special Price
                                </span>
                                <span className="text-xl font-bold text-orange-600">
                                  {formatPrice(product.special_price)}
                                </span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">
                                  Discount
                                </span>
                                <Badge
                                  variant="destructive"
                                  className="text-xs"
                                >
                                  -
                                  {Math.round(
                                    (((product.regular_price || 0) -
                                      product.special_price) /
                                      (product.regular_price || 1)) *
                                      100
                                  )}
                                  %
                                </Badge>
                              </div>
                            </>
                          )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Product Status & Actions */}
                  <Card className="gap-0 py-0">
                    <CardHeader className="py-3 px-4">
                      <CardTitle className="text-base">Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-4 grid grid-cols-2 gap-3">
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
                        onClick={() => onToggleStatus(product)}
                      >
                        {product.status === "active" ? (
                          <>
                            <ToggleLeft className="mr-2 h-4 w-4" />
                            Deactivate Product
                          </>
                        ) : (
                          <>
                            <ToggleRight className="mr-2 h-4 w-4" />
                            Activate Product
                          </>
                        )}
                      </Button>

                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setShowBarcodeModal(true)}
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
                    </CardContent>
                  </Card>

                  {/* Product Flags */}
                  {product.shipping_weight && (
                    <Card className="gap-0 py-0">
                      <CardHeader className="py-3 px-4">
                        <CardTitle className="text-base">
                          Product Attributes
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4 space-y-2">
                        {product.shipping_weight && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">
                              Shipping Weight
                            </span>
                            <span className="text-sm font-medium">
                              {product.shipping_weight}g
                            </span>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Timeline */}
                  <Card className="gap-0 py-0">
                    <CardHeader className="py-3 px-4">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Timeline
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-4 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          Created
                        </span>
                        <span className="text-sm font-medium">
                          {formatDate(product.created_at)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          Updated
                        </span>
                        <span className="text-sm font-medium">
                          {formatDate(product.updated_at)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            {/* Variants Tab */}
            <TabsContent
              value="variants"
              className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4"
            >
              {variantsError ? (
                <div className="text-center py-12">
                  <Layers className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                  <h3 className="text-lg font-medium mb-2">
                    Error Loading Variants
                  </h3>
                  <p className="text-muted-foreground">{variantsError}</p>
                </div>
              ) : variants.length === 0 ? (
                <div className="text-center py-12">
                  <Layers className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                  <h3 className="text-lg font-medium mb-2">
                    No Variants Found
                  </h3>
                  <p className="text-muted-foreground">
                    This product doesn't have any variants configured.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {/* Variants List */}
                  <Card className="gap-0 py-0">
                    <CardHeader className="py-3 px-4">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Layers className="h-4 w-4" />
                        Product Variants ({variants.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-4 space-y-2">
                      {variants.map((variant) => (
                        <Card
                          key={variant._id}
                          className={`cursor-pointer transition-all duration-200 ${
                            selectedVariant?._id === variant._id
                              ? "border-primary shadow-md"
                              : "border-border hover:shadow-sm"
                          }`}
                          onClick={() => {
                            setSelectedVariant(variant);
                            setSelectedVariantImage(0);
                          }}
                        >
                          <CardContent className="p-4">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant="outline"
                                    className="font-mono text-xs"
                                  >
                                    {variant.SKU}
                                  </Badge>
                                  <Badge
                                    variant={
                                      variant.variant_type === "base"
                                        ? "default"
                                        : "secondary"
                                    }
                                    className="capitalize"
                                  >
                                    {variant.variant_type}
                                  </Badge>
                                </div>
                                <div className="text-right">
                                  <div className="text-sm font-medium text-green-600">
                                    {formatPrice(variant.regular_price)}
                                  </div>
                                  {variant.special_price && (
                                    <div className="text-xs text-orange-600">
                                      {formatPrice(variant.special_price)}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>
                                  <span className="text-muted-foreground">
                                    Stock:
                                  </span>
                                  <span className="ml-1 font-medium">
                                    {variant.stock}
                                  </span>
                                </div>
                              </div>

                              {variant.attributes &&
                                variant.attributes.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {variant.attributes.map(
                                      (attr, attrIndex) => (
                                        <Badge
                                          key={attrIndex}
                                          variant="outline"
                                          className="text-xs"
                                        >
                                          {attr.attribute_id.attribute_name}:{" "}
                                          {attr.attribute_item_id.item_name}
                                        </Badge>
                                      )
                                    )}
                                  </div>
                                )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Selected Variant Details */}
                  <div className="space-y-4">
                    {selectedVariant ? (
                      <>
                        {/* Variant Images */}
                        {selectedVariant.image_url &&
                          selectedVariant.image_url.length > 0 && (
                            <Card className="gap-0 py-0">
                              <CardHeader className="py-3 px-4">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <ImageIcon className="h-4 w-4" />
                                  Variant Images
                                </CardTitle>
                              </CardHeader>
                              <CardContent className="px-4 pb-4 space-y-3">
                                {/* Main Variant Image */}
                                <div className="aspect-square rounded-lg overflow-hidden bg-muted">
                                  <img
                                    src={
                                      getFullUrl(
                                        selectedVariant.image_url[
                                          selectedVariantImage
                                        ]
                                      ) || "/placeholder.svg"
                                    }
                                    alt={`${
                                      product.title || "Product"
                                    } variant`}
                                    className="w-full h-full object-cover"
                                  />
                                </div>

                                {/* Variant Thumbnails */}
                                {selectedVariant.image_url.length > 1 && (
                                  <div className="grid grid-cols-4 gap-2">
                                    {selectedVariant.image_url.map(
                                      (image: string, index: number) => (
                                        <button
                                          key={index}
                                          onClick={() =>
                                            setSelectedVariantImage(index)
                                          }
                                          className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                                            selectedVariantImage === index
                                              ? "border-primary"
                                              : "border-border hover:border-muted-foreground"
                                          }`}
                                        >
                                          <img
                                            src={
                                              getFullUrl(image) ||
                                              "/placeholder.svg"
                                            }
                                            alt={`Variant image ${index + 1}`}
                                            className="w-full h-full object-cover"
                                          />
                                        </button>
                                      )
                                    )}
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          )}

                        {/* Variant Details */}
                        <Card className="gap-0 py-0">
                          <CardHeader className="py-3 px-4">
                            <CardTitle className="text-base flex items-center gap-2">
                              <ShoppingCart className="h-4 w-4" />
                              Variant Details
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="px-4 pb-4 space-y-3">
                            {/* Pricing */}
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <label className="text-sm font-medium text-muted-foreground">
                                  Regular Price
                                </label>
                                <div className="text-lg font-semibold text-green-600">
                                  {formatPrice(selectedVariant.regular_price)}
                                </div>
                              </div>
                              {selectedVariant.special_price && (
                                <div className="space-y-2">
                                  <label className="text-sm font-medium text-muted-foreground">
                                    Special Price
                                  </label>
                                  <div className="text-lg font-semibold text-orange-600">
                                    {formatPrice(selectedVariant.special_price)}
                                  </div>
                                </div>
                              )}
                            </div>

                            <Separator />

                            {/* Additional Details */}
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">
                                  Stock:
                                </span>
                                <span className="ml-2 font-medium">
                                  {selectedVariant.stock} units
                                </span>
                              </div>
                              {selectedVariant.barcode && (
                                <div>
                                  <span className="text-muted-foreground">
                                    Barcode:
                                  </span>
                                  <span className="ml-2 font-mono">
                                    {selectedVariant.barcode}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Attributes */}
                            {selectedVariant.attributes &&
                              selectedVariant.attributes.length > 0 && (
                                <>
                                  <Separator />
                                  <div className="space-y-3">
                                    <h4 className="font-medium">Attributes</h4>
                                    <div className="grid grid-cols-1 gap-2">
                                      {selectedVariant.attributes.map(
                                        (attr, index) => (
                                          <div
                                            key={index}
                                            className="flex items-center justify-between p-2 bg-muted/30 rounded-md"
                                          >
                                            <span className="text-sm font-medium">
                                              {attr.attribute_id.attribute_name}
                                            </span>
                                            <Badge variant="secondary">
                                              {attr.attribute_item_id.item_name}
                                            </Badge>
                                          </div>
                                        )
                                      )}
                                    </div>
                                  </div>
                                </>
                              )}
                          </CardContent>
                        </Card>
                      </>
                    ) : (
                      <Card className="gap-0 py-0">
                        <CardContent className="p-8 text-center">
                          <Layers className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                          <h3 className="text-lg font-medium mb-2">
                            Select a Variant
                          </h3>
                          <p className="text-muted-foreground">
                            Choose a variant from the list to view its details.
                          </p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* Combo Products Tab */}
            {product.type === "combo" && (
              <TabsContent
                value="combos"
                className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4"
              >
                {comboError ? (
                  <div className="text-center py-12">
                    <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                    <h3 className="text-lg font-medium mb-2">
                      Error Loading Combo Items
                    </h3>
                    <p className="text-muted-foreground">{comboError}</p>
                  </div>
                ) : comboProducts.length === 0 ? (
                  <div className="text-center py-12">
                    <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                    <h3 className="text-lg font-medium mb-2">
                      No Combo Items Found
                    </h3>
                    <p className="text-muted-foreground">
                      This combo product doesn't have any items configured.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Card className="gap-0 py-0">
                      <CardHeader className="py-3 px-4">
                        <CardTitle className="text-base flex items-center gap-2">
                          <ShoppingCart className="h-4 w-4" />
                          Combo Items ({comboProducts.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4">
                        <div className="space-y-4">
                          {comboProducts.map((comboItem) => (
                            <Card key={comboItem._id} className="border-border">
                              <CardContent className="p-4">
                                <div className="flex items-center justify-between">
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-3">
                                      <h4 className="font-medium text-lg">
                                        {comboItem.product_id.title}
                                      </h4>
                                      <Badge
                                        variant="outline"
                                        className="font-mono text-xs"
                                      >
                                        {comboItem.product_id.SKU}
                                      </Badge>
                                    </div>
                                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                      <span>
                                        Added:{" "}
                                        {formatDate(comboItem.created_at)}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="text-right space-y-1">
                                    <div className="text-lg font-semibold text-green-600">
                                      {formatPrice(
                                        comboItem.product_id.regular_price
                                      )}
                                    </div>
                                    {comboItem.product_id.special_price && (
                                      <div className="text-sm text-orange-600">
                                        Special:{" "}
                                        {formatPrice(
                                          comboItem.product_id.special_price
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </TabsContent>
            )}

            {/* Details Tab */}
            <TabsContent
              value="details"
              className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4"
            >
              <div className="grid gap-4 lg:grid-cols-2">
                {/* Product Details */}
                <Card className="gap-0 py-0">
                  <CardHeader className="py-3 px-4">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Info className="h-4 w-4" />
                      Detailed Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-3">
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">
                          Product Title
                        </label>
                        <p className="font-medium">
                          {product.title || "Untitled Product"}
                        </p>
                      </div>

                      {product.subtitle && (
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">
                            Subtitle
                          </label>
                          <p className="text-sm">{product.subtitle}</p>
                        </div>
                      )}

                      <div>
                        <label className="text-sm font-medium text-muted-foreground">
                          Slug
                        </label>
                        <p className="font-mono text-sm bg-muted/30 p-2 rounded">
                          {product.slug || "N/A"}
                        </p>
                      </div>

                      {product.short_description && (
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">
                            Short Description
                          </label>
                          <p className="text-sm">{product.short_description}</p>
                        </div>
                      )}

                      {product.long_description && (
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">
                            Long Description
                          </label>
                          <div
                            className="text-sm max-h-32 overflow-y-auto p-3 bg-muted/30 rounded"
                            dangerouslySetInnerHTML={{
                              __html: product.long_description,
                            }}
                          ></div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Technical Information */}
                <Card className="gap-0 py-0">
                  <CardHeader className="py-3 px-4">
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Technical Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-3">
                    <div className="grid grid-cols-1 gap-3 text-sm">
                      {/* <div className="flex justify-between">
                      <span className="text-muted-foreground">Product ID:</span>
                      <span className="font-mono">{product._id || "N/A"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">SKU:</span>
                      <span className="font-mono">{product.SKU || "N/A"}</span>
                    </div> */}
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Type:</span>
                        <Badge variant="outline" className="capitalize">
                          {product.type || "Unknown"}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Status:</span>
                        <Badge
                          variant={
                            product.status === "active"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {product.status || "Unknown"}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Landing Product:
                        </span>
                        <Badge
                          variant={
                            product.is_campaigned_product
                              ? "default"
                              : "secondary"
                          }
                        >
                          {product.is_campaigned_product ? "Yes" : "No"}
                        </Badge>
                      </div>

                      {product.barcode && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            Barcode:
                          </span>
                          <span className="font-mono">{product.barcode}</span>
                        </div>
                      )}

                      {product.shipping_weight && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            Shipping Weight:
                          </span>
                          <span>{product.shipping_weight}g</span>
                        </div>
                      )}

                      <Separator />

                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Category:</span>
                        <span className="font-medium">
                          {typeof product.category_id === "object" &&
                          product.category_id?.title
                            ? product.category_id.title
                            : typeof product.category_id === "string"
                            ? product.category_id
                            : "N/A"}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Brand:</span>
                        <span className="font-medium">
                          {typeof product.brand === "object" &&
                          product.brand?.title
                            ? product.brand.title
                            : typeof product.brand === "string"
                            ? product.brand
                            : "N/A"}
                        </span>
                      </div>

                      <Separator />

                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Created:</span>
                        <span>{formatDate(product.created_at)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Last Updated:
                        </span>
                        <span>{formatDate(product.updated_at)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Media Tab */}
            <TabsContent
              value="media"
              className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4"
            >
              <Card className="gap-0 py-0">
                <CardHeader className="py-3 px-4">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ImageIcon className="h-4 w-4" />
                    Product Images ({product.images?.length || 0})
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  {product.images && product.images.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {product.images.map((image, index) => (
                        <div key={index} className="space-y-2">
                          <div className="aspect-square rounded-lg overflow-hidden bg-muted relative group">
                            <img
                              src={getFullUrl(image) || "/placeholder.svg"}
                              alt={`${product.title || "Product"} ${index + 1}`}
                              className="w-full h-full object-cover transition-transform group-hover:scale-105"
                            />
                            {index === 0 && (
                              <Badge className="absolute top-2 left-2">
                                Main Image
                              </Badge>
                            )}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedImage(index);
                                  setShowImageViewer(true);
                                }}
                                className="bg-white text-black hover:bg-gray-100"
                              >
                                View Full Size
                              </Button>
                            </div>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">
                              Image {index + 1}
                              {index === 0 && " (Main)"}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <ImageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                      <h3 className="text-lg font-medium mb-2">No Images</h3>
                      <p className="text-muted-foreground">
                        This product doesn't have any images uploaded.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Variant Images Summary */}
              {variants.length > 0 && (
                <Card className="gap-0 py-0">
                  <CardHeader className="py-3 px-4">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Layers className="h-4 w-4" />
                      Variant Images Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4">
                    <div className="space-y-3">
                      {variants.map((variant) => (
                        <div key={variant._id} className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="outline"
                              className="font-mono text-xs"
                            >
                              {variant.SKU}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              ({variant.image_url?.length || 0} images)
                            </span>
                          </div>

                          {variant.image_url && variant.image_url.length > 0 ? (
                            <div className="grid grid-cols-8 gap-2">
                              {variant.image_url
                                .slice(0, 8)
                                .map((image: string, index: number) => (
                                  <div
                                    key={index}
                                    className="aspect-square rounded overflow-hidden bg-muted"
                                  >
                                    <img
                                      src={
                                        getFullUrl(image) || "/placeholder.svg"
                                      }
                                      alt={`Variant ${variant.SKU} image ${
                                        index + 1
                                      }`}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                ))}
                              {variant.image_url.length > 8 && (
                                <div className="aspect-square rounded bg-muted flex items-center justify-center">
                                  <span className="text-xs text-muted-foreground">
                                    +{variant.image_url.length - 8}
                                  </span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              No variant-specific images
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>

        {/* Barcode Generator Modal */}
        <BarcodeGeneratorModalEnhanced
          product={{
            _id: product._id,
            title: product.title,
            SKU: product.SKU,
            barcode: product.barcode,
          }}
          variants={variants.map((v) => ({
            _id: v._id,
            SKU: v.SKU,
            barcode: v.barcode,
            variant_type: v.variant_type,
          }))}
          open={showBarcodeModal}
          onOpenChange={setShowBarcodeModal}
        />
      </Dialog>
    </>
  );
}
