"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Share2, ImageIcon, Loader2, ClipboardMinus } from "lucide-react";
import {
  Product as AdminProduct,
  ProductVariant as AdminProductVariant,
  VariantAttributeData,
} from "@/features/admin/products/types/products.types";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import {
  getProductVariants,
  getVariantAttributes,
  getProductCombos,
} from "@/features/admin/products/lib/api/productService";
import { toast } from "sonner";
import { OrderForm } from "./OrderForm";
import {
  getProductCampaigns,
  ProductCampaign,
  ProductCampaignProduct,
  trackCampaignConversion,
} from "@/lib/api/product-campaigns";
import { CampaignHeader } from "./CampaignHeader";
import { CampaignProductSelector } from "./CampaignProductSelector";

// Helper functions
const formatPrice = (price: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
  }).format(price);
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

// Custom debounce hook
function useDebounce(callback: (...args: any[]) => void, delay: number) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  let timeoutId: NodeJS.Timeout | null = null;
  const debouncedCallback = useMemo(() => {
    return (...args: any[]) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      timeoutId = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    };
  }, [delay]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, []);

  return debouncedCallback;
}

interface VariantWithAttributes extends AdminProductVariant {
  attributes?: VariantAttributeData[];
}

interface ComboItem {
  _id: string;
  combo_product_id: string;
  product_id: {
    _id: string;
    title: string;
    SKU: string;
    regular_price: number;
    special_price?: number;
    images?: string[];
    slug?: string;
  };
  created_at: string;
  updated_at: string;
}

interface ProductDetailsProps {
  product: AdminProduct;
  campaignData?: {
    campaigns: ProductCampaign[];
    immediate_campaign: ProductCampaign | null;
    product: {
      _id: string;
      title: string;
      slug: string;
    };
    total: number;
    meta: {
      fetched_at: string;
      filter_criteria: {
        status: string;
        not_expired: boolean;
        contains_product_variants: number;
      };
    };
  } | null;
}

export function ProductDetails({
  product: initialProduct,
  campaignData,
}: ProductDetailsProps) {
  const [product, setProduct] = useState<AdminProduct>(initialProduct);
  const [selectedImage, setSelectedImage] = useState(0);
  const [variants, setVariants] = useState<VariantWithAttributes[]>([]);
  const [selectedVariant, setSelectedVariant] =
    useState<VariantWithAttributes | null>(null);
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [comboItems, setComboItems] = useState<ComboItem[]>([]);
  const [loadingComboItems, setLoadingComboItems] = useState(false);

  // Campaign state - initialized with server data
  const [campaigns, setCampaigns] = useState<ProductCampaign[]>(
    campaignData?.campaigns || []
  );
  const [activeCampaign, setActiveCampaign] = useState<ProductCampaign | null>(
    campaignData?.immediate_campaign || null
  );
  const [selectedCampaignProduct, setSelectedCampaignProduct] =
    useState<ProductCampaignProduct | null>(null);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);

  // Order form state
  const [orderForm, setOrderForm] = useState({
    userName: "",
    phoneNumber: "",
    address: "",
    district: "",
    courierOption: "",
    paymentMethod: "",
    agreeToTerms: false,
  });

  // Initialize campaign product selection when campaign data is available
  useEffect(() => {
    if (activeCampaign) {
      const currentProductInCampaign = activeCampaign.products.find(
        (p) => p.product.slug === product.slug
      );
      if (currentProductInCampaign) {
        setSelectedCampaignProduct(currentProductInCampaign);
      }
    }
  }, [activeCampaign, product.slug]);

  // Fetch variants and combo items when component mounts
  useEffect(() => {
    if (product._id) {
      fetchProductVariants();
      if (product.type === "combo") {
        fetchComboItems();
      }
    }
  }, [product._id, product.type]);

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
      if (variantsWithAttributes.length > 0) {
        setSelectedVariant(variantsWithAttributes[0]);
        setSelectedImage(0);
      }
    } catch (error) {
      console.error("Error fetching variants:", error);
      toast.error("Failed to load product variants");
    } finally {
      setLoadingVariants(false);
    }
  };

  // handleIncompleOrder function
  const handleIncompleOrder = async () => {
    try {
      const payload = {
        phone: orderForm.phoneNumber,
        email: "",
        address: orderForm.address,
        name: orderForm.userName,
        district: orderForm.district,
        product_variant_id: selectedVariant?._id,
        quantity: quantity,
        unit_price: currentPrice,
        order_source: null,
        order_tag: null,
        customer_tag: null,
        order_status: "pending",
        payment_method: orderForm.paymentMethod,
        payment_status: "unpaid",
        subtotal: totalPrice,
        delivery_location:
          orderForm.courierOption === "inside_dhaka"
            ? "inside_dhaka"
            : "outside_dhaka",
      };

      const res = await fetch("/api/admin/order-management/incomplete-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      console.log("Res json:", json);
      if (!json?.success) {
        toast.error(json?.error?.message || "Failed to create order");
        return;
      }

      const data = json.data || {};
      if (data.GatewayPageURL) {
        window.location.href = data.GatewayPageURL;
      } else if (data.bkashURL) {
        window.location.href = data.bkashURL;
      } else if (data.order_id) {
        // toast.success("Order placed successfully!");
      } else {
        // toast.info("Order created, but no payment step returned.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Error placing order");
    }
  };

  const debouncedHandleIncompleOrder = useDebounce(handleIncompleOrder, 300);
  // Trigger debounced handleIncompleOrder when phoneNumber changes
  useEffect(() => {
    const phoneNumber = orderForm.phoneNumber
      .replace("-", "")
      .replace("+", "")
      .replace(" ", "");
    if (phoneNumber.length > 10 && Number(phoneNumber)) {
      debouncedHandleIncompleOrder();
    } else {
      console.log("Invalid phone number");
    }
  }, [orderForm, debouncedHandleIncompleOrder]);

  const fetchComboItems = async () => {
    if (!product || product.type !== "combo") return;

    setLoadingComboItems(true);
    try {
      const response = await getProductCombos(product._id);
      setComboItems(response.data.combo_items || []);
    } catch (error) {
      console.error("Error fetching combo items:", error);
      toast.error("Failed to load combo items");
    } finally {
      setLoadingComboItems(false);
    }
  };

  const priceRange = calculatePriceRange(variants);
  const totalStock = getTotalStock(variants);

  const currentImages = useMemo(() => {
    if (
      selectedVariant &&
      selectedVariant.image_url &&
      selectedVariant.image_url.length > 0
    ) {
      return selectedVariant.image_url;
    }
    return product.images || [];
  }, [selectedVariant, product.images]);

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

  // Pricing logic that considers campaign products
  const currentPrice = useMemo(() => {
    if (activeCampaign && selectedCampaignProduct) {
      return (
        selectedCampaignProduct.variant_price.special ||
        selectedCampaignProduct.variant_price.regular
      );
    }
    return selectedVariant
      ? selectedVariant.special_price || selectedVariant.regular_price
      : product.regular_price;
  }, [
    selectedVariant,
    product.regular_price,
    activeCampaign,
    selectedCampaignProduct,
  ]);

  const originalPrice = useMemo(() => {
    if (activeCampaign && selectedCampaignProduct) {
      return selectedCampaignProduct.variant_price.regular;
    }
    return selectedVariant
      ? selectedVariant.regular_price
      : product.regular_price;
  }, [
    selectedVariant,
    product.regular_price,
    activeCampaign,
    selectedCampaignProduct,
  ]);

  const isOnSale = useMemo(() => {
    if (activeCampaign && selectedCampaignProduct) {
      return (
        selectedCampaignProduct.variant_price.special &&
        selectedCampaignProduct.variant_price.special <
          selectedCampaignProduct.variant_price.regular
      );
    }
    return selectedVariant
      ? selectedVariant.special_price &&
          selectedVariant.special_price < selectedVariant.regular_price
      : product.special_price && product.special_price < product.regular_price;
  }, [
    selectedVariant,
    product.special_price,
    product.regular_price,
    activeCampaign,
    selectedCampaignProduct,
  ]);

  const savings = originalPrice - currentPrice;
  const totalPrice = currentPrice * quantity;
  const courierFee = orderForm.courierOption === "outside_dhaka" ? 120 : 60;
  const finalTotal = totalPrice + courierFee;

  const handleOrderFormChange = (field: string, value: string | boolean) => {
    if (field === "phoneNumber" && typeof value === "string") {
      const phoneNumber = value
        .replace("-", "")
        .replace("+", "")
        .replace(" ", "");
      setOrderForm((prev) => ({ ...prev, [field]: phoneNumber }));
    } else {
      setOrderForm((prev) => ({ ...prev, [field]: value }));
    }
  };

  const handleVariantSelection = (variant: VariantWithAttributes) => {
    setSelectedVariant(variant);
    setSelectedImage(0);
  };

  const handleCampaignProductSelection = (
    campaignProduct: ProductCampaignProduct
  ) => {
    setSelectedCampaignProduct(campaignProduct);
    // Update the current product being displayed if it's different
    if (campaignProduct.product.slug !== product.slug) {
      // Note: In a real implementation, you might want to navigate to the selected product page
      // For now, we'll just update the selected campaign product
    }
  };

  const handlePlaceOrder = async () => {
    if (
      !orderForm.userName ||
      !orderForm.phoneNumber ||
      !orderForm.address ||
      !orderForm.courierOption ||
      !orderForm.paymentMethod ||
      !orderForm.agreeToTerms
    ) {
      toast.error(
        "Please fill in all required fields and agree to terms and conditions."
      );
      return;
    }

    if (
      !selectedVariant?._id &&
      (!activeCampaign || !selectedCampaignProduct)
    ) {
      alert("Please select a product variant.");
      return;
    }

    try {
      // Determine which product/variant to order
      let variantToOrder = selectedVariant?._id;
      let unitPrice = currentPrice;

      if (activeCampaign && selectedCampaignProduct) {
        // If ordering from a campaign, use the selected campaign product
        variantToOrder = selectedCampaignProduct.variant_id;
        unitPrice =
          selectedCampaignProduct.variant_price.special ||
          selectedCampaignProduct.variant_price.regular;
      }

      const payload = {
        phone: orderForm.phoneNumber,
        email: "",
        address: orderForm.address,
        name: orderForm.userName,
        district: orderForm.district,
        items: [
          {
            product_variant_id: variantToOrder,
            quantity: quantity,
            unit_price: unitPrice,
          },
        ],
        order_source: null,
        order_tag: null,
        customer_tag: null,
        order_status: "pending",
        payment_method: orderForm.paymentMethod,
        payment_status: "unpaid",
        subtotal: unitPrice * quantity,
        delivery_location:
          orderForm.courierOption === "inside_dhaka"
            ? "inside_dhaka"
            : "outside_dhaka",
        campaign_id: activeCampaign?._id || undefined,
      };

      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      console.log("Res json:", json);
      if (!json?.success) {
        toast.error(json?.error?.message || "Failed to create order");
        return;
      }

      const data = json.data || {};
      if (data.GatewayPageURL) {
        window.location.href = data.GatewayPageURL;
      } else if (data.bkashURL) {
        window.location.href = data.bkashURL;
      } else if (data.order_id) {
        toast.success("Order placed successfully!");

        // Track campaign conversion if applicable
        if (activeCampaign) {
          await trackCampaignConversion(activeCampaign._id);
        }
      } else {
        toast.info("Order created, but no payment step returned.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Error placing order");
    }
  };

  return (
    <div className="w-full">
      {/* Breadcrumbs */}
      <div className="max-w-7xl mx-auto px-4 py-4">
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
      </div>

      {/* Campaign Header - Show if product is in an active campaign */}
      {activeCampaign && !loadingCampaigns && (
        <div className="max-w-7xl mx-auto px-4 mb-6">
          <CampaignHeader campaign={activeCampaign} />
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4">
        {/* Campaign Product Selector - Show if campaign has multiple products */}
        {activeCampaign &&
          activeCampaign.products.length > 1 &&
          !loadingCampaigns && (
            <div className="mb-6">
              <CampaignProductSelector
                products={activeCampaign.products}
                campaignId={activeCampaign._id}
                currentProductSlug={product.slug}
                selectedProduct={selectedCampaignProduct}
                onProductSelect={handleCampaignProductSelection}
              />
            </div>
          )}
        {!activeCampaign && (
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
                    {!activeCampaign &&
                      selectedVariant &&
                      selectedVariant.image_url &&
                      selectedVariant.image_url.length > 0 && (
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
                  {currentImages.map((image: string, index: number) => (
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
                  {/* <Badge
                    variant="outline"
                    className="bg-green-50 text-green-700 border-green-200"
                  >
                    In Stock
                  </Badge>
                  {product.status === "inactive" && (
                    <Badge
                      variant="outline"
                      className="bg-orange-50 text-orange-700 border-orange-200"
                    >
                      Pre-order
                    </Badge>
                  )} */}
                  {product.type === "combo" && (
                    <Badge
                      variant="outline"
                      className="bg-purple-50 text-purple-700 border-purple-200"
                    >
                      Combo Package
                    </Badge>
                  )}
                </div>

                <h1 className="text-2xl font-semibold text-foreground">
                  {enhancedName}
                </h1>

                {/* Rating */}
                {/* <div className="flex items-center gap-2">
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
              </div> */}
              </div>

              {/* Pricing */}
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-semibold">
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
              {!activeCampaign && variants.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">
                      Variant: {selectedVariant?.SKU || "N/A"}
                    </span>
                    {/* <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedVariant(null);
                        setSelectedImage(0);
                      }}
                      disabled={!selectedVariant}
                    >
                      Clear Selection
                    </Button> */}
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
              {!activeCampaign && (
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Quantity</Label>
                  <div className="flex items-center border rounded-md w-fit bg-white">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const newQuantity = Math.max(1, quantity - 1);
                        setQuantity(newQuantity);
                      }}
                      disabled={quantity <= 1}
                      className="px-3 hover:bg-gray-100 transition-colors"
                    >
                      -
                    </Button>
                    <span className="px-4 py-2 text-sm min-w-[3rem] text-center font-medium bg-gray-50 border-x">
                      {quantity}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const maxStock = selectedVariant
                          ? Math.max(0, Number(selectedVariant.stock) || 0)
                          : Math.max(0, totalStock);
                        const newQuantity = Math.min(maxStock, quantity + 1);
                        setQuantity(newQuantity);
                      }}
                      disabled={
                        selectedVariant
                          ? quantity >=
                            Math.max(0, Number(selectedVariant.stock) || 0)
                          : quantity >= Math.max(0, totalStock)
                      }
                      className="px-3 hover:bg-gray-100 transition-colors"
                    >
                      +
                    </Button>
                  </div>
                  {/* <p className="text-sm text-muted-foreground">
                    {selectedVariant
                      ? Math.max(0, Number(selectedVariant.stock) || 0)
                      : Math.max(0, totalStock)}{" "}
                    items available
                  </p> */}
                </div>
              )}

              {/* Available Variants */}
              {!activeCampaign && variants.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">Available Variants</h3>
                  {loadingVariants ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                      <span className="text-sm">Loading variants...</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {variants
                        .filter((variant) => {
                          // If there's more than 1 variant, exclude base variants
                          if (variants.length > 1) {
                            return variant.variant_type !== "base";
                          }
                          // If there's only 1 variant, show it regardless of type
                          return true;
                        })
                        .map((variant) => (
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
                                    variant.special_price ||
                                      variant.regular_price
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
                                        {attr.attribute_item_id?.item_name ||
                                          "N/A"}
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

              {/* Combo Items Display - Only show for combo products */}
              {product.type === "combo" && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">Combo Items</h3>
                  {loadingComboItems ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                      <span className="text-sm">Loading combo items...</span>
                    </div>
                  ) : comboItems.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                      {comboItems.map((item) => (
                        <div
                          key={item._id}
                          className="p-4 border rounded-lg hover:shadow-md transition-shadow"
                        >
                          <div className="flex gap-3">
                            {/* Product Image */}
                            <div className="w-16 h-16 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
                              {item.product_id.images &&
                              item.product_id.images.length > 0 ? (
                                <img
                                  src={item.product_id.images[0]}
                                  alt={item.product_id.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                  <ImageIcon className="h-6 w-6" />
                                </div>
                              )}
                            </div>

                            {/* Product Details */}
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-sm mb-1 truncate">
                                {item.product_id.title}
                              </h4>
                              <p className="text-xs text-muted-foreground mb-2">
                                SKU: {item.product_id.SKU}
                              </p>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm">
                                  {formatPrice(
                                    item.product_id.special_price ||
                                      item.product_id.regular_price
                                  )}
                                </span>
                                {item.product_id.special_price &&
                                  item.product_id.special_price <
                                    item.product_id.regular_price && (
                                    <span className="text-xs text-muted-foreground line-through">
                                      {formatPrice(
                                        item.product_id.regular_price
                                      )}
                                    </span>
                                  )}
                              </div>
                            </div>
                          </div>

                          {/* View Product Link */}
                          {item.product_id.slug && (
                            <div className="mt-3 pt-3 border-t">
                              <Link
                                href={`/products/${item.product_id.slug}`}
                                className="text-xs text-primary hover:underline"
                              >
                                View Individual Product →
                              </Link>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <span className="text-2xl">📦</span>
                      </div>
                      <p className="text-sm">No combo items found</p>
                    </div>
                  )}

                  {/* Combo Pricing Summary */}
                  {comboItems.length > 0 && (
                    <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <h4 className="font-semibold text-sm text-blue-900 mb-2">
                        Combo Package Benefits
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-blue-700">
                            Individual Total:
                          </span>
                          <span className="text-blue-700">
                            {formatPrice(
                              comboItems.reduce(
                                (total, item) =>
                                  total +
                                  (item.product_id.special_price ||
                                    item.product_id.regular_price),
                                0
                              )
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between font-semibold">
                          <span className="text-blue-900">Combo Price:</span>
                          <span className="text-blue-900">
                            {formatPrice(currentPrice)}
                          </span>
                        </div>
                        {currentPrice <
                          comboItems.reduce(
                            (total, item) =>
                              total +
                              (item.product_id.special_price ||
                                item.product_id.regular_price),
                            0
                          ) && (
                          <div className="flex justify-between text-green-600 font-semibold">
                            <span>You Save:</span>
                            <span>
                              {formatPrice(
                                comboItems.reduce(
                                  (total, item) =>
                                    total +
                                    (item.product_id.special_price ||
                                      item.product_id.regular_price),
                                  0
                                ) - currentPrice
                              )}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  size="lg"
                  className=" w-fit"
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
            </div>
          </div>
        )}

        {/* Additional Product Information */}
        <div className="mt-8 space-y-8">
          {/* Product Description */}
          {!activeCampaign && (
            <Card className="border py-0 border-gray-200 shadow-none overflow-hidden">
              <CardContent className="p-0">
                {/* Header */}
                <div className=" px-6 py-4 border-b border-gray-300">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                      <ClipboardMinus className="w-4 h-4 text-white" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      Product Description
                    </h2>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  {product.long_description ? (
                    <div className="prose prose-lg max-w-none">
                      <div
                        className={`text-gray-700 leading-relaxed text-base tracking-wide ${
                          /[\u0980-\u09FF]/.test(product.long_description)
                            ? "font-bengali"
                            : "font-english"
                        }`}
                        style={{ lineHeight: "1.8" }}
                        dangerouslySetInnerHTML={{
                          __html: product.long_description,
                        }}
                      />
                    </div>
                  ) : (
                    <div className="bg-gray-50 rounded-lg p-6 border-l-4 border-blue-500">
                      <div
                        className={`text-gray-600 text-base italic ${
                          /[\u0980-\u09FF]/.test(
                            product.short_description || ""
                          )
                            ? "font-bengali"
                            : "font-english"
                        }`}
                        dangerouslySetInnerHTML={{
                          __html:
                            product.short_description ||
                            "No detailed description available for this product.",
                        }}
                      />
                    </div>
                  )}

                  {/* Additional Info Footer */}
                  <div className="mt-6 pt-4 border-t border-gray-100">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary" className="text-xs">
                        Authentic Product
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        Quality Guaranteed
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        Fast Delivery
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Product Specifications */}
          {/* <Card>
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
          </Card> */}

          {/* Order Form Component */}
          <OrderForm
            enhancedName={
              activeCampaign && selectedCampaignProduct
                ? selectedCampaignProduct.product.title
                : enhancedName
            }
            currentPrice={currentPrice}
            quantity={quantity}
            totalPrice={totalPrice}
            courierFee={courierFee}
            orderForm={orderForm}
            onOrderFormChange={handleOrderFormChange}
            onPlaceOrder={handlePlaceOrder}
            campaign={activeCampaign}
            selectedCampaignProduct={selectedCampaignProduct}
          />
        </div>
      </div>
    </div>
  );
}
