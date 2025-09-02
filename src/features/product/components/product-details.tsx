"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Star,
  Heart,
  Share2,
  Truck,
  Shield,
  RotateCcw,
  User,
  Package,
  CreditCard,
  Phone,
  CircleUserRound,
  MapPinHouse,
  Rocket,
  HandCoins,
  Landmark,
  Smartphone,
  Loader2,
  Info,
  Layers,
  BarChart3,
  ImageIcon,
  Tag,
  DollarSign,
  Calendar,
  ShoppingCart,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  Product as AdminProduct,
  ProductVariant as AdminProductVariant,
  VariantAttributeData,
} from "@/features/admin/products/types/products.types";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import {
  getProductVariants,
  getVariantAttributes,
} from "@/features/admin/products/lib/api/productService";
import { toast } from "sonner";

// Helper functions
const formatPrice = (price: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price / 100);
};

const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
};

const calculatePriceRange = (variants: AdminProductVariant[]) => {
  if (variants.length === 0) return null;

  const prices = variants.map((v) => v.special_price || v.regular_price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);

  return { minPrice, maxPrice };
};

const getTotalStock = (variants: AdminProductVariant[]) => {
  return variants.reduce(
    (total, variant) => total + Number(variant.stock || 0),
    0
  );
};

interface VariantWithAttributes extends AdminProductVariant {
  attributes?: VariantAttributeData[];
}

interface ProductDetailsProps {
  product: AdminProduct;
}

export function ProductDetails({
  product: initialProduct,
}: ProductDetailsProps) {
  const [product, setProduct] = useState<AdminProduct>(initialProduct);
  const [selectedImage, setSelectedImage] = useState(0);
  const [variants, setVariants] = useState<VariantWithAttributes[]>([]);
  const [selectedVariant, setSelectedVariant] =
    useState<VariantWithAttributes | null>(null);
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [selectedVariantImage, setSelectedVariantImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  // Order form state
  const [orderForm, setOrderForm] = useState({
    userName: "",
    phoneNumber: "",
    address: "",
    courierOption: "",
    paymentMethod: "",
    agreeToTerms: false,
  });

  // Fetch variants when component mounts
  useEffect(() => {
    if (product._id) {
      fetchProductVariants();
    }
  }, [product._id]);

  const fetchProductVariants = async () => {
    if (!product) return;

    setLoadingVariants(true);
    try {
      const response = await getProductVariants(product._id);
      const variantsData = response.data.variants || [];

      // Fetch attributes for each variant
      const variantsWithAttributes = await Promise.all(
        variantsData.map(async (variant) => {
          try {
            if (variant.variant_type === "variant") {
              const attributesResponse = await getVariantAttributes(
                variant._id
              );
              return {
                ...variant,
                attributes: attributesResponse.data.attributes || [],
              };
            }
            return { ...variant, attributes: [] };
          } catch (error) {
            console.error(
              `Error fetching attributes for variant ${variant._id}:`,
              error
            );
            return { ...variant, attributes: [] };
          }
        })
      );

      setVariants(variantsWithAttributes);
      // Set the first variant as selected by default
      if (variantsWithAttributes.length > 0) {
        setSelectedVariant(variantsWithAttributes[0]);
        setSelectedVariantImage(0);
      }
    } catch (error) {
      console.error("Error fetching variants:", error);
      toast.error("Failed to load product variants");
    } finally {
      setLoadingVariants(false);
    }
  };

  const priceRange = calculatePriceRange(variants);
  const totalStock = getTotalStock(variants);

  // Enhanced product name based on selected variant
  const enhancedName = useMemo(() => {
    let name = product.title;
    if (selectedVariant?.attributes && selectedVariant.attributes.length > 0) {
      const attributeValues = selectedVariant.attributes
        .map((attr) => attr.attribute_item_id?.item_name || "N/A")
        .join(", ");
      name = `${product.title} - ${attributeValues}`;
    }
    return name;
  }, [product.title, selectedVariant]);

  const currentPrice = selectedVariant
    ? selectedVariant.special_price || selectedVariant.regular_price
    : product.regular_price;
  const isOnSale = selectedVariant
    ? selectedVariant.special_price &&
      selectedVariant.special_price < selectedVariant.regular_price
    : product.special_price && product.special_price < product.regular_price;

  const totalPrice = currentPrice * quantity;
  const courierFee = orderForm.courierOption === "outside-dhaka" ? 120 : 60;
  const finalTotal = totalPrice + courierFee;

  const handleOrderFormChange = (field: string, value: string | boolean) => {
    setOrderForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePlaceOrder = () => {
    if (
      !orderForm.userName ||
      !orderForm.phoneNumber ||
      !orderForm.address ||
      !orderForm.courierOption ||
      !orderForm.paymentMethod ||
      !orderForm.agreeToTerms
    ) {
      alert(
        "Please fill in all required fields and agree to terms and conditions."
      );
      return;
    }

    // Handle order placement logic here
    console.log("Order placed:", {
      product: enhancedName,
      variant: selectedVariant,
      quantity,
      totalPrice: finalTotal,
      orderForm,
    });
    alert("Order placed successfully! We will contact you soon.");
  };

  return (
    <div className="py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Categories", href: "/categories" },
            {
              label:
                typeof product.category_id === "object"
                  ? product.category_id.title
                  : "Products",
              href: `/categories/${
                typeof product.category_id === "object"
                  ? product.category_id._id
                  : product.category_id
              }`,
            },
            { label: product.title, href: `/products/${product.slug}` },
          ]}
        />

        {/* Product Header */}
        <div className="mt-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <h1 className="text-3xl font-bold text-foreground">
              {enhancedName}
            </h1>
            <Badge
              variant={product.status === "active" ? "default" : "secondary"}
            >
              {product.status}
            </Badge>
            {product.is_landing && (
              <Badge
                variant="outline"
                className="bg-blue-50 text-blue-700 border-blue-200"
              >
                Landing Product
              </Badge>
            )}
          </div>

          {product.subtitle && (
            <p className="text-lg text-muted-foreground">{product.subtitle}</p>
          )}
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <Info className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="variants" className="flex items-center gap-2">
              <Layers className="h-4 w-4" />
              Variants ({variants.length})
            </TabsTrigger>
            <TabsTrigger value="details" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Details
            </TabsTrigger>
            <TabsTrigger value="order" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Place Order
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Left Column - Main Product Info */}
              <div className="space-y-6">
                {/* Product Images */}
                <Card>
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="aspect-square w-full bg-gray-100 rounded-lg overflow-hidden">
                        {product.images && product.images.length > 0 ? (
                          <img
                            src={
                              product.images[selectedImage] || product.images[0]
                            }
                            alt={product.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <ImageIcon className="h-16 w-16" />
                          </div>
                        )}
                      </div>

                      {product.images && product.images.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto">
                          {product.images.map((image, index) => (
                            <button
                              key={index}
                              onClick={() => setSelectedImage(index)}
                              className={`flex-shrink-0 w-16 h-16 rounded-md overflow-hidden border-2 ${
                                selectedImage === index
                                  ? "border-primary"
                                  : "border-gray-200"
                              }`}
                            >
                              <img
                                src={image}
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

                {/* Product Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Tag className="h-5 w-5" />
                      Product Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-lg mb-2">
                        {product.title}
                      </h3>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline">{product.SKU}</Badge>
                        <Badge variant="outline">
                          {typeof product.brand === "object"
                            ? product.brand.title
                            : product.brand}
                        </Badge>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Category:</span>
                        <p className="font-medium">
                          {typeof product.category_id === "object"
                            ? product.category_id.title
                            : "N/A"}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Type:</span>
                        <p className="font-medium capitalize">{product.type}</p>
                      </div>
                    </div>

                    {product.short_description && (
                      <div>
                        <span className="text-muted-foreground text-sm">
                          Short Description:
                        </span>
                        <p className="text-sm leading-relaxed mt-1">
                          {product.short_description}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Pricing & Actions */}
              <div className="space-y-6">
                {/* Pricing */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5" />
                      Pricing
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-bold">
                          {formatPrice(currentPrice)}
                        </span>
                        {isOnSale && (
                          <span className="text-lg text-muted-foreground line-through">
                            {formatPrice(
                              selectedVariant?.regular_price ||
                                product.regular_price
                            )}
                          </span>
                        )}
                      </div>

                      {priceRange && variants.length > 1 && (
                        <p className="text-sm text-muted-foreground">
                          Price range: {formatPrice(priceRange.minPrice)} -{" "}
                          {formatPrice(priceRange.maxPrice)}
                        </p>
                      )}

                      {variants.length > 0 && (
                        <p className="text-sm text-muted-foreground">
                          Total stock: {totalStock} units
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1">
                        <Heart className="w-4 h-4 mr-2" />
                        Add to Wishlist
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1">
                        <Share2 className="w-4 h-4 mr-2" />
                        Share
                      </Button>
                    </div>

                    {/* Quantity Selector */}
                    <div className="space-y-2">
                      <Label>Quantity</Label>
                      <div className="flex items-center border rounded-md">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          disabled={quantity <= 1}
                        >
                          -
                        </Button>
                        <span className="px-4 py-2 text-sm">{quantity}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const maxStock = selectedVariant
                              ? Number(selectedVariant.stock)
                              : 1;
                            setQuantity(Math.min(maxStock, quantity + 1));
                          }}
                          disabled={
                            selectedVariant
                              ? quantity >= Number(selectedVariant.stock)
                              : false
                          }
                        >
                          +
                        </Button>
                      </div>
                      {selectedVariant && (
                        <p className="text-xs text-muted-foreground">
                          {selectedVariant.stock} units available
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Features */}
                <Card>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 gap-4">
                      <div className="flex items-center space-x-3">
                        <Truck className="w-5 h-5 text-blue-600" />
                        <span className="text-sm">
                          Free shipping on orders over $50
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Shield className="w-5 h-5 text-green-600" />
                        <span className="text-sm">
                          2-year warranty included
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <RotateCcw className="w-5 h-5 text-orange-600" />
                        <span className="text-sm">30-day return policy</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Timeline */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      Product Timeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Created:</span>
                      <span>{formatDate(product.created_at)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Last Updated:
                      </span>
                      <span>{formatDate(product.updated_at)}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Variants Tab */}
          <TabsContent value="variants" className="space-y-6">
            {loadingVariants ? (
              <div className="flex items-center justify-center py-12">
                <div className="flex items-center gap-3">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <p className="text-lg text-muted-foreground">
                    Loading variants...
                  </p>
                </div>
              </div>
            ) : variants.length === 0 ? (
              <div className="text-center py-12">
                <Layers className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="text-lg font-medium mb-2">No Variants Found</h3>
                <p className="text-muted-foreground">
                  This product doesn't have any variants configured.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Variants List */}
                <Card>
                  <CardHeader>
                    <CardTitle>
                      Available Variants ({variants.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {variants.map((variant) => (
                      <div
                        key={variant._id}
                        className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                          selectedVariant?._id === variant._id
                            ? "border-primary bg-primary/5"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        onClick={() => setSelectedVariant(variant)}
                      >
                        <div className="flex justify-between items-start">
                          <div className="space-y-1">
                            <h4 className="font-medium">
                              {variant.variant_type === "base"
                                ? "Base Variant"
                                : "Variant"}
                            </h4>
                            {variant.attributes &&
                              variant.attributes.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {variant.attributes.map((attr, index) => (
                                    <Badge
                                      key={index}
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      {attr.attribute_item_id?.item_name ||
                                        "N/A"}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">
                              {formatPrice(
                                variant.special_price || variant.regular_price
                              )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Stock: {variant.stock}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Selected Variant Details */}
                <div className="space-y-6">
                  {selectedVariant ? (
                    <Card>
                      <CardHeader>
                        <CardTitle>Variant Details</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">SKU:</span>
                            <p className="font-medium">{selectedVariant.SKU}</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Type:</span>
                            <p className="font-medium capitalize">
                              {selectedVariant.variant_type}
                            </p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">
                              Regular Price:
                            </span>
                            <p className="font-medium">
                              {formatPrice(selectedVariant.regular_price)}
                            </p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">
                              Special Price:
                            </span>
                            <p className="font-medium">
                              {selectedVariant.special_price
                                ? formatPrice(selectedVariant.special_price)
                                : "N/A"}
                            </p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">
                              Stock:
                            </span>
                            <p className="font-medium">
                              {selectedVariant.stock} units
                            </p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Unit:</span>
                            <p className="font-medium">
                              {selectedVariant.product_unit || "piece"}
                            </p>
                          </div>
                        </div>

                        {selectedVariant.attributes &&
                          selectedVariant.attributes.length > 0 && (
                            <div>
                              <span className="text-muted-foreground text-sm">
                                Attributes:
                              </span>
                              <div className="flex flex-wrap gap-2 mt-1">
                                {selectedVariant.attributes.map(
                                  (attr, index) => (
                                    <Badge key={index} variant="secondary">
                                      {attr.attribute_item_id?.item_name ||
                                        "N/A"}
                                    </Badge>
                                  )
                                )}
                              </div>
                            </div>
                          )}

                        {selectedVariant.variant_wise_image &&
                          selectedVariant.variant_wise_image.length > 0 && (
                            <div>
                              <span className="text-muted-foreground text-sm mb-2 block">
                                Variant Images:
                              </span>
                              <div className="grid grid-cols-4 gap-2">
                                {selectedVariant.variant_wise_image.map(
                                  (image, index) => (
                                    <div
                                      key={index}
                                      className="aspect-square bg-gray-100 rounded-lg overflow-hidden"
                                    >
                                      <img
                                        src={image}
                                        alt={`Variant ${index + 1}`}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  )
                                )}
                              </div>
                            </div>
                          )}
                      </CardContent>
                    </Card>
                  ) : (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <p className="text-muted-foreground">
                          Select a variant to view details
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Details Tab */}
          <TabsContent value="details" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Product Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Info className="h-5 w-5" />
                    Detailed Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <span className="text-muted-foreground text-sm">
                        Product Title:
                      </span>
                      <p className="font-medium">{product.title}</p>
                    </div>

                    {product.short_description && (
                      <div>
                        <span className="text-muted-foreground text-sm">
                          Short Description:
                        </span>
                        <p className="text-sm leading-relaxed">
                          {product.short_description}
                        </p>
                      </div>
                    )}

                    {product.long_description && (
                      <div>
                        <span className="text-muted-foreground text-sm">
                          Long Description:
                        </span>
                        <p className="text-sm leading-relaxed">
                          {product.long_description}
                        </p>
                      </div>
                    )}

                    <div>
                      <span className="text-muted-foreground text-sm">
                        Brand:
                      </span>
                      <p className="font-medium">
                        {typeof product.brand === "object"
                          ? product.brand.title
                          : product.brand}
                      </p>
                    </div>

                    <div>
                      <span className="text-muted-foreground text-sm">
                        Category:
                      </span>
                      <p className="font-medium">
                        {typeof product.category_id === "object"
                          ? product.category_id.title
                          : "N/A"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Technical Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Technical Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">SKU:</span>
                      <span className="font-medium">{product.SKU}</span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Slug:</span>
                      <span className="font-medium">{product.slug}</span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Type:</span>
                      <span className="font-medium capitalize">
                        {product.type}
                      </span>
                    </div>

                    <Separator />

                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Regular Price:
                      </span>
                      <span className="font-medium">
                        {formatPrice(product.regular_price)}
                      </span>
                    </div>

                    {product.special_price && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Special Price:
                        </span>
                        <span className="font-medium">
                          {formatPrice(product.special_price)}
                        </span>
                      </div>
                    )}

                    {product.barcode && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Barcode:</span>
                        <span className="font-medium">{product.barcode}</span>
                      </div>
                    )}

                    {product.shipping_weight && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Shipping Weight:
                        </span>
                        <span className="font-medium">
                          {product.shipping_weight} kg
                        </span>
                      </div>
                    )}

                    <Separator />

                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Status:</span>
                      <Badge
                        variant={
                          product.status === "active" ? "default" : "secondary"
                        }
                      >
                        {product.status}
                      </Badge>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Landing Product:
                      </span>
                      <span className="font-medium">
                        {product.is_landing ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Order Tab */}
          <TabsContent value="order" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="max-w-4xl mx-auto"
            >
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl font-bold text-center">
                    Place Your Order
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Customer Information */}
                    <div className="space-y-6">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <User className="w-5 h-5" />
                        Customer Information
                      </h3>

                      <div className="space-y-4">
                        <div>
                          <Label
                            htmlFor="userName"
                            className="flex items-center gap-2"
                          >
                            <CircleUserRound className="w-4 h-4" />
                            Full Name *
                          </Label>
                          <Input
                            id="userName"
                            placeholder="Enter your full name"
                            value={orderForm.userName}
                            onChange={(e) =>
                              handleOrderFormChange("userName", e.target.value)
                            }
                          />
                        </div>

                        <div>
                          <Label
                            htmlFor="phoneNumber"
                            className="flex items-center gap-2"
                          >
                            <Phone className="w-4 h-4" />
                            Phone Number *
                          </Label>
                          <Input
                            id="phoneNumber"
                            placeholder="Enter your phone number"
                            value={orderForm.phoneNumber}
                            onChange={(e) =>
                              handleOrderFormChange(
                                "phoneNumber",
                                e.target.value
                              )
                            }
                          />
                        </div>

                        <div>
                          <Label
                            htmlFor="address"
                            className="flex items-center gap-2"
                          >
                            <MapPinHouse className="w-4 h-4" />
                            Address *
                          </Label>
                          <Textarea
                            id="address"
                            placeholder="Enter your full address"
                            value={orderForm.address}
                            onChange={(e) =>
                              handleOrderFormChange("address", e.target.value)
                            }
                          />
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h4 className="font-medium flex items-center gap-2">
                          <Rocket className="w-4 h-4" />
                          Delivery Options
                        </h4>
                        <div className="space-y-2">
                          <label className="flex items-center space-x-2">
                            <input
                              type="radio"
                              name="courier"
                              value="inside-dhaka"
                              checked={
                                orderForm.courierOption === "inside-dhaka"
                              }
                              onChange={(e) =>
                                handleOrderFormChange(
                                  "courierOption",
                                  e.target.value
                                )
                              }
                            />
                            <span>Inside Dhaka (৳60)</span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input
                              type="radio"
                              name="courier"
                              value="outside-dhaka"
                              checked={
                                orderForm.courierOption === "outside-dhaka"
                              }
                              onChange={(e) =>
                                handleOrderFormChange(
                                  "courierOption",
                                  e.target.value
                                )
                              }
                            />
                            <span>Outside Dhaka (৳120)</span>
                          </label>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h4 className="font-medium flex items-center gap-2">
                          <HandCoins className="w-4 h-4" />
                          Payment Method
                        </h4>
                        <div className="space-y-2">
                          <label className="flex items-center space-x-2">
                            <input
                              type="radio"
                              name="payment"
                              value="cash-on-delivery"
                              checked={
                                orderForm.paymentMethod === "cash-on-delivery"
                              }
                              onChange={(e) =>
                                handleOrderFormChange(
                                  "paymentMethod",
                                  e.target.value
                                )
                              }
                            />
                            <span className="flex items-center gap-2">
                              <Package className="w-4 h-4" />
                              Cash on Delivery
                            </span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input
                              type="radio"
                              name="payment"
                              value="bkash"
                              checked={orderForm.paymentMethod === "bkash"}
                              onChange={(e) =>
                                handleOrderFormChange(
                                  "paymentMethod",
                                  e.target.value
                                )
                              }
                            />
                            <span className="flex items-center gap-2">
                              <Smartphone className="w-4 h-4" />
                              bKash
                            </span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input
                              type="radio"
                              name="payment"
                              value="bank-transfer"
                              checked={
                                orderForm.paymentMethod === "bank-transfer"
                              }
                              onChange={(e) =>
                                handleOrderFormChange(
                                  "paymentMethod",
                                  e.target.value
                                )
                              }
                            />
                            <span className="flex items-center gap-2">
                              <Landmark className="w-4 h-4" />
                              Bank Transfer
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Order Summary */}
                    <div className="space-y-6">
                      <h3 className="text-lg font-semibold">Order Summary</h3>

                      <Card>
                        <CardContent className="p-4 space-y-4">
                          <div className="flex justify-between">
                            <span>Product:</span>
                            <span className="font-medium">{enhancedName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Price:</span>
                            <span className="font-medium">
                              {formatPrice(currentPrice)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Quantity:</span>
                            <span className="font-medium">{quantity}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Subtotal:</span>
                            <span className="font-medium">
                              {formatPrice(totalPrice)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Delivery Fee:</span>
                            <span className="font-medium">
                              {orderForm.courierOption
                                ? `৳${courierFee}`
                                : "Select delivery option"}
                            </span>
                          </div>
                          <Separator />
                          <div className="flex justify-between text-lg font-bold">
                            <span>Total:</span>
                            <span>
                              {orderForm.courierOption
                                ? `${formatPrice(totalPrice)} + ৳${courierFee}`
                                : "Select delivery option"}
                            </span>
                          </div>
                        </CardContent>
                      </Card>

                      <div className="flex items-start space-x-2">
                        <Checkbox
                          id="terms"
                          checked={orderForm.agreeToTerms}
                          onCheckedChange={(checked) =>
                            handleOrderFormChange(
                              "agreeToTerms",
                              checked as boolean
                            )
                          }
                        />
                        <Label
                          htmlFor="terms"
                          className="text-sm leading-relaxed"
                        >
                          I agree to the{" "}
                          <a
                            href="/terms"
                            className="text-primary hover:underline"
                          >
                            Terms and Conditions
                          </a>{" "}
                          and{" "}
                          <a
                            href="/privacy"
                            className="text-primary hover:underline"
                          >
                            Privacy Policy
                          </a>
                        </Label>
                      </div>

                      <Button
                        size="lg"
                        className="w-full"
                        onClick={handlePlaceOrder}
                        disabled={
                          !orderForm.userName ||
                          !orderForm.phoneNumber ||
                          !orderForm.address ||
                          !orderForm.courierOption ||
                          !orderForm.paymentMethod ||
                          !orderForm.agreeToTerms
                        }
                      >
                        <CreditCard className="w-5 h-5 mr-2" />
                        Confirm Order
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
