"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Share2, ShoppingCart, Star, ImageIcon, Loader2 } from "lucide-react";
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
import { OrderForm } from "./order-form";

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
  console.log(initialProduct, "initialProduct");
  const [product, setProduct] = useState<AdminProduct>(initialProduct);
  const [selectedImage, setSelectedImage] = useState(0);
  const [variants, setVariants] = useState<VariantWithAttributes[]>([]);
  const [selectedVariant, setSelectedVariant] =
    useState<VariantWithAttributes | null>(null);
  const [loadingVariants, setLoadingVariants] = useState(false);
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
        // Reset selected image when variant changes
        setSelectedImage(0);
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

  // Get current images based on selected variant
  const currentImages = useMemo(() => {
    if (
      selectedVariant &&
      selectedVariant.variant_wise_image &&
      selectedVariant.variant_wise_image.length > 0
    ) {
      return selectedVariant.variant_wise_image;
    }
    return product.images || [];
  }, [selectedVariant, product.images]);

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
  const originalPrice = selectedVariant
    ? selectedVariant.regular_price
    : product.regular_price;
  const isOnSale = selectedVariant
    ? selectedVariant.special_price &&
      selectedVariant.special_price < selectedVariant.regular_price
    : product.special_price && product.special_price < product.regular_price;

  const savings = originalPrice - currentPrice;
  const totalPrice = currentPrice * quantity;
  const courierFee = orderForm.courierOption === "outside-dhaka" ? 120 : 60;
  const finalTotal = totalPrice + courierFee;

  const handleOrderFormChange = (field: string, value: string | boolean) => {
    setOrderForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleVariantSelection = (variant: VariantWithAttributes) => {
    setSelectedVariant(variant);
    // Reset selected image to 0 when variant changes
    setSelectedImage(0);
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
                  ? product.category_id.slug
                  : product.category_id
              }`,
            },
            { label: product.title, href: `/products/${product.slug}` },
          ]}
        />

        {/* Main Product Layout */}
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          {/* Left Column - Product Images */}
          <div className="space-y-4">
            {/* Main Product Image */}
            <div className="aspect-square w-full bg-gray-100 rounded-lg overflow-hidden relative">
              {currentImages && currentImages.length > 0 ? (
                <>
                  <img
                    src={currentImages[selectedImage] || currentImages[0]}
                    alt={product.title}
                    className="w-full h-full object-cover"
                  />
                  {selectedVariant &&
                    selectedVariant.variant_wise_image &&
                    selectedVariant.variant_wise_image.length > 0 && (
                      <div className="absolute top-2 left-2">
                        <Badge
                          variant="outline"
                          className="bg-white/90 text-xs"
                        >
                          Variant Image
                        </Badge>
                      </div>
                    )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <ImageIcon className="h-16 w-16" />
                </div>
              )}
            </div>

            {/* Thumbnail Images */}
            {currentImages && currentImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {currentImages.map((image, index) => (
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

          {/* Right Column - Product Details & Actions */}
          <div className="space-y-6">
            {/* Status & Title */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-green-50 text-green-700 border-green-200"
                >
                  In Stock
                </Badge>
                {product.is_landing && (
                  <Badge
                    variant="outline"
                    className="bg-blue-50 text-blue-700 border-blue-200"
                  >
                    Upcoming
                  </Badge>
                )}
                {product.status === "inactive" && (
                  <Badge
                    variant="outline"
                    className="bg-orange-50 text-orange-700 border-orange-200"
                  >
                    Pre-order
                  </Badge>
                )}
              </div>

              <h1 className="text-3xl font-bold text-foreground">
                {enhancedName}
              </h1>

              {/* Rating */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= 4
                          ? "text-yellow-400 fill-current"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">
                  4.0 (5 reviews)
                </span>
              </div>
            </div>

            {/* Pricing */}
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="text-3xl font-bold">
                  {formatPrice(currentPrice)}
                </span>
                {isOnSale && (
                  <span className="text-xl text-muted-foreground line-through">
                    {formatPrice(originalPrice)}
                  </span>
                )}
              </div>
              {isOnSale && (
                <Badge variant="destructive" className="w-fit">
                  Save {formatPrice(savings)}
                </Badge>
              )}
            </div>

            {/* Variant Selection */}
            {variants.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    Variant: {selectedVariant?.SKU || "N/A"}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedVariant(null);
                      setSelectedImage(0);
                    }}
                    disabled={!selectedVariant}
                  >
                    Clear Selection
                  </Button>
                </div>

                {/* Color Options */}
                {variants.some((v) =>
                  v.attributes?.some((attr) =>
                    attr.attribute_item_id?.item_name
                      ?.toLowerCase()
                      .includes("color")
                  )
                ) && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Color</Label>
                    <div className="flex gap-2">
                      {variants
                        .filter((v) =>
                          v.attributes?.some((attr) =>
                            attr.attribute_item_id?.item_name
                              ?.toLowerCase()
                              .includes("color")
                          )
                        )
                        .map((variant) => {
                          const colorAttr = variant.attributes?.find((attr) =>
                            attr.attribute_item_id?.item_name
                              ?.toLowerCase()
                              .includes("color")
                          );
                          const colorName =
                            colorAttr?.attribute_item_id?.item_name || "N/A";
                          const isSelected =
                            selectedVariant?._id === variant._id;

                          return (
                            <button
                              key={variant._id}
                              onClick={() => handleVariantSelection(variant)}
                              className={`px-4 py-2 rounded-md border text-sm transition-colors ${
                                isSelected
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-gray-200 hover:border-gray-300"
                              }`}
                            >
                              {colorName}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quantity & Stock */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Quantity</Label>
              <div className="flex items-center border rounded-md w-fit">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                  className="px-3"
                >
                  -
                </Button>
                <span className="px-4 py-2 text-sm min-w-[3rem] text-center">
                  {quantity}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const maxStock = selectedVariant
                      ? Number(selectedVariant.stock)
                      : totalStock;
                    setQuantity(Math.min(maxStock, quantity + 1));
                  }}
                  disabled={
                    selectedVariant
                      ? quantity >= Number(selectedVariant.stock)
                      : quantity >= totalStock
                  }
                  className="px-3"
                >
                  +
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                {selectedVariant ? selectedVariant.stock : totalStock} items
                available
              </p>
            </div>

            {/* Available Variants */}
            {variants.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Available Variants</h3>
                {loadingVariants ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    <span className="text-sm">Loading variants...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {variants.map((variant) => (
                      <div
                        key={variant._id}
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          selectedVariant?._id === variant._id
                            ? "border-primary bg-primary/5"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        onClick={() => handleVariantSelection(variant)}
                      >
                        <div className="space-y-2">
                          <div className="flex justify-between items-start">
                            <h4 className="font-medium text-sm">
                              {variant.variant_type === "base"
                                ? "Base Variant"
                                : "Variant"}
                            </h4>
                            <p className="font-semibold text-sm">
                              {formatPrice(
                                variant.special_price || variant.regular_price
                              )}
                            </p>
                          </div>
                          {variant.attributes &&
                            variant.attributes.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {variant.attributes.map((attr, index) => (
                                  <Badge
                                    key={index}
                                    variant="outline"
                                    className="text-xs"
                                  >
                                    {attr.attribute_item_id?.item_name || "N/A"}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          <p className="text-xs text-muted-foreground">
                            Stock: {variant.stock}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button size="lg" className="flex-1">
                <ShoppingCart className="w-5 h-5 mr-2" />
                Add to Cart
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  // Scroll to order form
                  const orderSection =
                    document.getElementById("order-form-section");
                  orderSection?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Order Now
              </Button>
            </div>

            {/* Social Sharing */}
            <div className="flex items-center gap-3 pt-4">
              <span className="text-sm text-muted-foreground">Share:</span>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="w-10 h-10 p-0">
                  <span className="text-green-600 text-lg">📱</span>
                </Button>
                <Button variant="ghost" size="sm" className="w-10 h-10 p-0">
                  <span className="text-blue-600 text-lg">📘</span>
                </Button>
                <Button variant="ghost" size="sm" className="w-10 h-10 p-0">
                  <Share2 className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Product Features */}
            <div className="space-y-3 pt-4">
              <div className="grid grid-cols-1 gap-3">
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 text-sm">👤</span>
                  </div>
                  <span className="text-sm">
                    Ea deleniti cumque ad voluptatum quo.
                  </span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-green-600 text-sm">🏷️</span>
                  </div>
                  <span className="text-sm">
                    Quo laudantium accusamus veritatis expedita omnis.
                  </span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="text-purple-600 text-sm">✨</span>
                  </div>
                  <span className="text-sm">
                    Soluta omnis autem accusantium rerum qui veniam.
                  </span>
                </div>
              </div>
            </div>

            {/* Certifications */}
            <div className="space-y-3 pt-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <span className="text-blue-600 text-lg font-bold">ISO</span>
                  </div>
                  <span className="text-xs font-medium">ISO Certified</span>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <span className="text-green-600 text-lg font-bold">✓</span>
                  </div>
                  <span className="text-xs font-medium">Quality Assured</span>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <span className="text-orange-600 text-lg font-bold">
                      10
                    </span>
                  </div>
                  <span className="text-xs font-medium">
                    10 Years of Service
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Product Information */}
        <div className="mt-16 space-y-8">
          {/* Product Description */}
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold mb-4">
                Product Description
              </h2>
              {product.long_description ? (
                <div className="prose max-w-none">
                  <p
                    className="text-muted-foreground leading-relaxed"
                    dangerouslySetInnerHTML={{
                      __html: product.long_description,
                    }}
                  />
                </div>
              ) : (
                <p
                  className="text-muted-foreground"
                  dangerouslySetInnerHTML={{
                    __html:
                      product.short_description ||
                      "No detailed description available for this product.",
                  }}
                />
              )}
            </CardContent>
          </Card>

          {/* Product Specifications */}
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold mb-4">Specifications</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">SKU</span>
                    <span className="font-medium">{product.SKU}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Brand</span>
                    <span className="font-medium">
                      {typeof product.brand === "object"
                        ? product.brand.title
                        : product.brand}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Category</span>
                    <span className="font-medium">
                      {typeof product.category_id === "object"
                        ? product.category_id.title
                        : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Type</span>
                    <span className="font-medium capitalize">
                      {product.type}
                    </span>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Status</span>
                    <Badge
                      variant={
                        product.status === "active" ? "default" : "secondary"
                      }
                    >
                      {product.status}
                    </Badge>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Created</span>
                    <span className="font-medium">
                      {formatDate(product.created_at)}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Updated</span>
                    <span className="font-medium">
                      {formatDate(product.updated_at)}
                    </span>
                  </div>
                  {product.barcode && (
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">Barcode</span>
                      <span className="font-medium">{product.barcode}</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Order Form Component */}
          <OrderForm
            enhancedName={enhancedName}
            currentPrice={currentPrice}
            quantity={quantity}
            totalPrice={totalPrice}
            courierFee={courierFee}
            orderForm={orderForm}
            onOrderFormChange={handleOrderFormChange}
            onPlaceOrder={handlePlaceOrder}
          />
        </div>
      </div>
    </div>
  );
}
