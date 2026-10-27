"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { useCartStore } from "@/store/cart-store";
import { useSession } from "next-auth/react";
import {
  Gift,
  ImageIcon,
  Loader2,
  ClipboardMinus,
  MessageCircle,
  Copy,
  Share,
  ShoppingCart,
  ShoppingBag,
  ShoppingBagIcon,
} from "lucide-react";
import {
  Product as AdminProduct,
  ProductVariant as AdminProductVariant,
  VariantAttributeData,
} from "@/features/admin/products/types/products.types";
import {
  getProductVariants,
  getVariantAttributes,
  getProductCombos,
} from "@/features/admin/products/lib/api/productService";
import { toast } from "sonner";
import { OrderForm } from "./OrderForm";
import {
  ProductCampaign,
  ProductCampaignProduct,
  trackCampaignConversion,
} from "@/lib/api/product-campaigns";
import { CampaignHeader } from "./CampaignHeader";
import { IOrderFormData } from "../types/product";
import { formatPrice, calculatePriceRange } from "../util";
import ProductDetailsSkeleton from "./ProductDetailsSkeleton";
import { getFullUrl } from "@/lib/uploadToCloud";
import { trackProductView, trackPurchase } from "@/lib/gtm-events";
import { storePendingPurchase } from "@/lib/gtm-purchase-storage";
import { useOrderFormSettings } from "@/features/admin/order-form-settings/hooks/useOrderFormSettings";
import {
  useSpinReward,
  spinDiscountOf,
  spinFreeDeliveryOf,
  spinRewardCodeOf,
} from "@/features/client/spin-and-win/hooks/useSpinReward";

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
  const { data: session } = useSession();

  // Fetch order form settings
  const { settings: formSettings } = useOrderFormSettings();

  const [product, setProduct] = useState<AdminProduct>(initialProduct);
  const [selectedImage, setSelectedImage] = useState(0);
  const [variants, setVariants] = useState<VariantWithAttributes[]>([]);
  const [selectedVariant, setSelectedVariant] =
    useState<VariantWithAttributes | null>(null);
  const [loadingVariants, setLoadingVariants] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [comboItems, setComboItems] = useState<ComboItem[]>([]);
  const [loadingComboItems, setLoadingComboItems] = useState(false);

  const [activeCampaign, setActiveCampaign] = useState<ProductCampaign | null>(
    campaignData?.immediate_campaign || null,
  );
  const [selectedCampaignProduct, setSelectedCampaignProduct] =
    useState<ProductCampaignProduct | null>(null);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);

  // Order form state
  const [orderForm, setOrderForm] = useState<IOrderFormData>({
    userName: "",
    phoneNumber: "",
    email: "",
    address: "",
    district: "",
    thana: "",
    courierOption: "",
    paymentMethod: "",
    agreeToTerms: true,
    coupon_code: "",
    coupon_discount_amount: 0,
    applied_coupon: undefined,
  });

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Offer state
  const [appliedOffer, setAppliedOffer] = useState<any>(null);
  const [offerLoading, setOfferLoading] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);

  // Auto-fill form data if user is logged in
  useEffect(() => {
    if (session?.user && session.user.role === "customer") {
      const user = session.user;
      setOrderForm((prev) => ({
        ...prev,
        userName: user.name || prev.userName,
        phoneNumber: user.phone || prev.phoneNumber,
        address: user.address || prev.address,
        district: user.district || prev.district,
        thana: user.thana || prev.thana,
      }));
    }
  }, [session]);

  // Initialize campaign product selection when campaign data is available
  useEffect(() => {
    console.log("Campaign data check:", {
      campaignData,
      activeCampaign,
      hasActiveCampaign: !!activeCampaign,
      campaignTitles: activeCampaign?.titles,
      campaignCoverImages: activeCampaign?.cover_images,
    });

    if (activeCampaign) {
      const currentProductInCampaign = activeCampaign.products.find(
        (p) => p.product.slug === product.slug,
      );
      if (currentProductInCampaign) {
        setSelectedCampaignProduct(currentProductInCampaign);
      }
    }
  }, [activeCampaign, product.slug, campaignData]);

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
                variant._id,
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
              error,
            );
            return { ...variant, attributes: [] };
          }
        }),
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

  // Track product view when variant is selected or product loads
  useEffect(() => {
    if (product && selectedVariant) {
      trackProductView(product, selectedVariant, activeCampaign);
    }
  }, [product, selectedVariant, activeCampaign]);

  // handleIncompleOrder function
  const handleIncompleOrder = async () => {
    // Skip if essential data is not available yet
    if (!selectedVariant?._id) {
      return;
    }

    try {
      const payload = {
        phone: orderForm.phoneNumber,
        email: "",
        address: orderForm.address,
        district: orderForm.district,
        thana: orderForm.thana,
        name: orderForm.userName,
        product_variant_id: selectedVariant._id,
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

  // Fetch customer offers when phone number changes (debounced)
  useEffect(() => {
    const phoneNumber = orderForm.phoneNumber;
    if (phoneNumber.length === 11 && Number(phoneNumber)) {
      // Use a timeout to debounce the offer fetch
      const timer = setTimeout(() => {
        fetchCustomerOffers(phoneNumber);
      }, 800);
      return () => clearTimeout(timer);
    } else if (phoneNumber.length === 0) {
      // Clear offer if phone number is cleared
      memoizedRemoveOffer.current();
    }
  }, [orderForm.phoneNumber]);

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
  // Effective delivery charge — reported back by OrderForm (global vs
  // per-product charges, highest wins, after free-delivery waivers).
  const [courierFee, setCourierFee] = useState(0);

  // 🎁 Product-level gift — configured in admin; applies wherever this
  // product is bought. Hidden when a campaign selection switched the
  // ordered product, or when the gift would be the product itself.
  const productGifts = useMemo(() => {
    // 🎁 Product gifts don't apply on campaign checkout — campaigns run
    // their own separate gift system.
    if (activeCampaign) return null;
    const gift = (product as any).gift_product;
    const rawVariants = Array.isArray(gift?.variant_ids)
      ? gift.variant_ids
      : [];
    const variants = rawVariants
      .map((v: any) => ({
        variant_id: String(v?._id ?? v),
        sku: v?.SKU || "",
      }))
      .filter((v: any) => v.variant_id && v.variant_id !== "undefined");
    if (!variants.length) return null;
    const giftProductId = String(
      gift.product_id?._id ?? gift.product_id ?? "",
    );
    if (!giftProductId || giftProductId === String(product._id)) return null;
    const giftProduct =
      typeof gift.product_id === "object" ? gift.product_id : null;
    return [
      {
        source_product_id: String(product._id),
        gift_product_id: giftProductId,
        price: Number(gift.price) || 0,
        required_quantity: Math.max(1, Number(gift.required_quantity) || 1),
        gift_quantity: Math.max(1, Number(gift.gift_quantity) || 1),
        title: giftProduct?.title || "Gift product",
        image: giftProduct?.images?.[0] || "",
        variants,
      },
    ];
  }, [product, activeCampaign]);

  // Chosen variant per product gift (defaults to the first one)
  const [productGiftVariantMap, setProductGiftVariantMap] = useState<
    Record<string, string>
  >({});
  useEffect(() => {
    if (!productGifts) return;
    setProductGiftVariantMap((prev) => {
      const next = { ...prev };
      productGifts.forEach((gift) => {
        if (!next[gift.source_product_id]) {
          next[gift.source_product_id] = gift.variants[0].variant_id;
        }
      });
      return next;
    });
  }, [productGifts]);

  // 🎁 Gift units the current quantity earns (buy X get Y) — the gift line
  // is only ordered once this is above zero
  const productGiftUnits = useMemo(() => {
    if (!productGifts?.length) return 0;
    const gift = productGifts[0];
    return (
      Math.floor(quantity / Math.max(1, gift.required_quantity || 1)) *
      Math.max(1, gift.gift_quantity || 1)
    );
  }, [productGifts, quantity]);

  // Calculate final prices with coupon and offer discounts
  const couponDiscount = appliedCoupon?.discount_amount || 0;

  // Check if offer is free delivery
  const isFreeDeliveryOffer = appliedOffer?.offer_type === "free_delivery";

  const offerDiscount = useMemo(() => {
    if (!appliedOffer) return 0;
    if (appliedOffer.offer_type === "percentage") {
      return Math.round(totalPrice * (appliedOffer.value / 100));
    } else if (appliedOffer.offer_type === "value") {
      return appliedOffer.value;
    } else if (appliedOffer.offer_type === "free_delivery") {
      // For free delivery, no discount on product subtotal
      return 0;
    }
    return 0;
  }, [appliedOffer, totalPrice]);

  // 🎁 Spin & Win reward for the variant currently being ordered.
  // Same hook the cart checkout uses, so a reward behaves identically
  // whether the customer buys from here or from the cart.
  const spinRewardItems = useMemo(() => {
    const variantId =
      activeCampaign && selectedCampaignProduct
        ? selectedCampaignProduct.variant_id
        : selectedVariant?._id;
    return variantId
      ? [{ product_variant_id: String(variantId), quantity }]
      : [];
  }, [selectedVariant, activeCampaign, selectedCampaignProduct, quantity]);

  const spinReward = useSpinReward(orderForm.phoneNumber, spinRewardItems);
  const spinDiscount = spinDiscountOf(spinReward);
  const spinFreeDelivery = spinFreeDeliveryOf(spinReward);

  // Apply offer discount only (coupon already applied in API)
  // NOTE: the spin discount is applied for display only — the server
  // recomputes it from the reward code during order creation.
  const discountedSubtotal = Math.max(0, totalPrice - offerDiscount);
  // Free delivery waiver: if offer is free_delivery, courier fee is waived
  const finalCourierFee =
    isFreeDeliveryOffer || spinFreeDelivery ? 0 : courierFee;
  const finalTotal =
    Math.max(0, discountedSubtotal - spinDiscount) + finalCourierFee;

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

  // Coupon functions
  const validateCoupon = async () => {
    if (!couponInput.trim()) {
      setCouponError("Please enter a coupon code");
      return;
    }

    setCouponLoading(true);
    setCouponError(null);

    try {
      // Prepare cart items for product/category validation
      const productId =
        typeof selectedVariant?.product_id === "string"
          ? selectedVariant.product_id
          : selectedVariant?.product_id?._id || product._id;

      // Handle category_id which might be an object or string (always from main product)
      const categoryIdRaw = product.category_id;
      const categoryId =
        typeof categoryIdRaw === "string" ? categoryIdRaw : categoryIdRaw?._id;

      const items = [
        {
          product_id: productId,
          category_id: categoryId,
          quantity: quantity,
          price: currentPrice,
        },
      ];

      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          coupon_code: couponInput.trim(),
          items: items,
          // For backward compatibility
          order_total: totalPrice,
        }),
      });

      const data = await response.json();

      if (data.success && data.valid) {
        setAppliedCoupon({
          ...data.coupon,
          eligible_items: data.eligible_items,
          eligible_subtotal: data.eligible_subtotal,
          non_eligible_subtotal: data.non_eligible_subtotal,
        });
        setOrderForm((prev) => ({
          ...prev,
          coupon_code: data.coupon.coupon_code,
          coupon_discount_amount: data.coupon.discount_amount,
          applied_coupon: data.coupon,
        }));
        setCouponInput("");
        setCouponError(null);
      } else {
        setCouponError(data.message || "Invalid coupon code");
        setAppliedCoupon(null);
        setOrderForm((prev) => ({
          ...prev,
          coupon_code: "",
          coupon_discount_amount: 0,
          applied_coupon: undefined,
        }));
      }
    } catch (error) {
      console.error("Error validating coupon:", error);
      setCouponError("Failed to validate coupon. Please try again.");
      setAppliedCoupon(null);
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
    setOrderForm((prev) => ({
      ...prev,
      coupon_code: "",
      coupon_discount_amount: 0,
      applied_coupon: undefined,
    }));
  };

  // Fetch customer offers when phone number is complete
  const fetchCustomerOffers = async (phoneNumber: string) => {
    if (!product._id) return;

    setOfferLoading(true);
    setOfferError(null);

    console.log("🔍 Fetching customer offers...", {
      phoneNumber,
      productId: product._id,
    });

    try {
      const res = await fetch(
        `/api/customer/offers?phone=${phoneNumber}&product_id=${product._id}`,
      );
      const json = await res.json();

      console.log("📦 Customer offers response:", json);

      // Extract offers from response - handle both data.offers and data.data.offers structures
      const offers = json.data?.offers || json.offers || [];

      if (json.success && offers.length > 0) {
        // Apply the first valid offer
        const offer = offers[0];
        console.log("✅ Applying offer:", offer);
        setAppliedOffer(offer);
        setOrderForm((prev) => ({
          ...prev,
          applied_offer: offer,
        }));
        toast.success(`Special offer applied: ${offer.title}`);
      } else {
        // No offers available for this customer/product
        console.log("❌ No offers found in response");
        setAppliedOffer(null);
        setOrderForm((prev) => ({
          ...prev,
          applied_offer: undefined,
        }));
      }
    } catch (error) {
      console.error("Error fetching customer offers:", error);
      // Don't show error for offers - they're optional
      setAppliedOffer(null);
    } finally {
      setOfferLoading(false);
    }
  };

  const removeOffer = () => {
    setAppliedOffer(null);
    setOfferError(null);
    setOrderForm((prev) => ({
      ...prev,
      applied_offer: undefined,
    }));
  };

  // Memoize removeOffer to avoid dependency issues
  const memoizedRemoveOffer = useRef(removeOffer);
  memoizedRemoveOffer.current = removeOffer;

  // Robust clipboard copy helper with fallback for non-secure contexts
  const copyToClipboard = async (text: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        toast.success("Product link copied to clipboard!");
        return true;
      }

      // Fallback for older browsers or non-secure contexts
      const textarea = document.createElement("textarea");
      textarea.value = text;
      // Avoid scrolling to bottom
      textarea.style.position = "fixed";
      textarea.style.top = "0";
      textarea.style.left = "0";
      textarea.style.width = "2em";
      textarea.style.height = "2em";
      textarea.style.padding = "0";
      textarea.style.border = "none";
      textarea.style.outline = "none";
      textarea.style.boxShadow = "none";
      textarea.style.background = "transparent";
      document.body.appendChild(textarea);
      textarea.select();

      try {
        const successful = document.execCommand("copy");
        if (successful) {
          toast.success("Product link copied to clipboard!");
        } else {
          toast.error("Copy to clipboard failed");
        }
      } catch (err) {
        toast.error("Copy to clipboard failed");
      }

      document.body.removeChild(textarea);
      return true;
    } catch (err) {
      console.error("Copy error:", err);
      toast.error("Failed to copy link");
      return false;
    }
  };

  const handleCampaignProductSelection = (
    campaignProduct: ProductCampaignProduct,
  ) => {
    setSelectedCampaignProduct(campaignProduct);
    // Update the current product being displayed if it's different
    if (campaignProduct.product.slug !== product.slug) {
      // Note: In a real implementation, you might want to navigate to the selected product page
      // For now, we'll just update the selected campaign product
    }
  };

  const handleQuantityChange = (newQuantity: number) => {
    setQuantity(newQuantity);
  };

  const handlePlaceOrder = async () => {
    // Validate required fields based on settings
    if (
      !orderForm.userName ||
      !orderForm.phoneNumber ||
      !orderForm.address ||
      (formSettings?.show_district &&
        formSettings?.district_required &&
        !orderForm.district) ||
      (formSettings?.show_thana &&
        formSettings?.thana_required &&
        !orderForm.thana) ||
      (formSettings?.show_email &&
        formSettings?.email_required &&
        !orderForm.email) ||
      !orderForm.courierOption ||
      !orderForm.paymentMethod ||
      !orderForm.agreeToTerms
    ) {
      toast.error(
        "Please fill in all required fields and agree to terms and conditions.",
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
        district: orderForm.district,
        thana: orderForm.thana,
        name: orderForm.userName,
        items: [
          {
            product_variant_id: variantToOrder,
            quantity: quantity,
            unit_price: unitPrice,
          },
          // 🎁 Product gift lines — only when the buy-X condition is met;
          // the server re-validates eligibility, quantity and price.
          ...(productGifts && productGiftUnits > 0
            ? productGifts.map((gift) => ({
                product_variant_id:
                  productGiftVariantMap[gift.source_product_id] ||
                  gift.variants[0].variant_id,
                quantity: productGiftUnits,
                unit_price: gift.price,
                is_gift: true,
              }))
            : []),
        ],
        order_source: null,
        order_tag: null,
        customer_tag: null,
        order_status: "pending",
        payment_method: orderForm.paymentMethod,
        payment_status: "unpaid",
        subtotal:
          unitPrice * quantity +
          (productGifts && productGiftUnits > 0
            ? productGifts[0].price * productGiftUnits
            : 0),
        delivery_location:
          orderForm.courierOption === "inside_dhaka"
            ? "inside_dhaka"
            : "outside_dhaka",
        campaign_id: activeCampaign?._id || undefined,
        product_gift_source_ids:
          productGifts?.map((g) => g.source_product_id) || undefined,
        // Coupon fields
        coupon_id: appliedCoupon?._id,
        coupon_code: appliedCoupon?.coupon_code,
        coupon_discount_type: appliedCoupon?.discount_type,
        coupon_discount_amount: appliedCoupon?.discount_amount,
        coupon_amount: appliedCoupon?.coupon_amount,
        // 🎁 Spin & Win — the code only. The server re-validates the
        // reward and recomputes the discount from database prices.
        spin_reward_code: spinRewardCodeOf(spinReward),
      };
      // Get Facebook tracking data for order attribution
      const fbTrackingData = (() => {
        if (typeof window !== "undefined") {
          const stored = sessionStorage.getItem("fb_ad_tracking");
          if (stored) {
            try {
              const parsed = JSON.parse(stored);
              const { stored_at, ...trackingData } = parsed;
              console.log("🔍 Facebook tracking data from sessionStorage:", trackingData);
              return trackingData;
            } catch (e) {
              console.error("Failed to parse Facebook tracking data:", e);
            }
          } else {
            console.log("ℹ️ No Facebook tracking data found in sessionStorage");
          }
        }
        return null;
      })();

      console.log("🔍 Sending Facebook tracking data to API:", fbTrackingData);

      const fpPromise = FingerprintJS.load();
      const fp = await fpPromise;
      const result = await fp.get();
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          device_id: result?.visitorId,
          facebook_tracking: fbTrackingData,
        }),
      });
      const json = await res.json();
      if (!json?.success) {
        // Extract detailed validation error message if available
        const errorMessage =
          json?.error?.details?.[0]?.message ||
          json?.error?.message ||
          "Failed to create order";
        toast.error(errorMessage);
        return;
      }

      const data = json.data || {};
      if (res.status === 403) {
        //ip/mobile blacklisted
        toast.error(data.message || "You are not allowed to place this order.");
      } else if (data.GatewayPageURL) {
        // Remove used offer before redirecting to SSLCommerz
        if (appliedOffer && appliedOffer.source_product_id) {
          try {
            const normalizedPhone = orderForm.phoneNumber.startsWith("+")
              ? orderForm.phoneNumber
              : `+88${orderForm.phoneNumber.replace(/^88/, "")}`;

            // Use navigator.sendBeacon for reliable delivery during redirect
            const blob = new Blob(
              [
                JSON.stringify({
                  phone: normalizedPhone,
                  offerIds: [appliedOffer.source_product_id],
                }),
              ],
              { type: "application/json" },
            );
            navigator.sendBeacon("/api/customer/offers", blob);
            console.log("✅ Removed used offer before SSLCommerz redirect");
          } catch (err) {
            console.error("❌ Error removing used offer:", err);
          }
        }
        window.location.href = data.GatewayPageURL;
      } else if (data.bkashURL) {
        // Remove used offer before redirecting to bkash
        if (appliedOffer && appliedOffer.source_product_id) {
          try {
            const normalizedPhone = orderForm.phoneNumber.startsWith("+")
              ? orderForm.phoneNumber
              : `+88${orderForm.phoneNumber.replace(/^88/, "")}`;

            // Use navigator.sendBeacon for reliable delivery during redirect
            const blob = new Blob(
              [
                JSON.stringify({
                  phone: normalizedPhone,
                  offerIds: [appliedOffer.source_product_id],
                }),
              ],
              { type: "application/json" },
            );
            navigator.sendBeacon("/api/customer/offers", blob);
            console.log("✅ Removed used offer before bkash redirect");
          } catch (err) {
            console.error("❌ Error removing used offer:", err);
          }
        }
        window.location.href = data.bkashURL;
      } else if (data.order_id) {
        // Track campaign conversion if applicable
        if (activeCampaign) {
          await trackCampaignConversion(activeCampaign._id);
        }

        // Store purchase data for GTM event on success page
        storePendingPurchase({
          orderId: data.order_id,
          orderData: {
            ...orderForm,
            quantity,
            customer_type: undefined, // Set to 'new' or 'returning' if you track this
          },
          product,
          variant: selectedVariant,
          totalPrice: unitPrice * quantity,
          deliveryFee: courierFee,
          coupon: appliedCoupon,
          transactionId: data.order_id,
          customerId: data.customer_id,
        });

        // Remove used offer from customer's offers array
        if (appliedOffer && appliedOffer.source_product_id) {
          try {
            const normalizedPhone = orderForm.phoneNumber.startsWith("+")
              ? orderForm.phoneNumber
              : `+88${orderForm.phoneNumber.replace(/^88/, "")}`;

            await fetch("/api/customer/offers", {
              method: "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                phone: normalizedPhone,
                offerIds: [appliedOffer.source_product_id],
              }),
            });
            console.log("✅ Removed used offer from customer");
          } catch (err) {
            console.error("❌ Error removing used offer:", err);
            // Don't fail the order if offer removal fails
          }
        }

        // For COD orders, redirect to success page
        // Offers are stored in the order document and fetched by the success page
        if (orderForm.paymentMethod === "cod") {
          const successUrl = `/order/success?order_id=${data.order_id}`;
          window.location.href = successUrl;
        } else {
          toast.success("Order placed successfully!");
        }
      } else {
        toast.info("Order created, but no payment step returned.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Error placing order");
    }
  };

  // Show skeleton loader while variants are loading initially
  if (loadingVariants && variants.length === 0) {
    return <ProductDetailsSkeleton />;
  }

  return (
    <div className="w-full">
      {/* Campaign Header - Show if product is in an active campaign */}
      {activeCampaign && !loadingCampaigns && (
        <div className="max-w-7xl mx-auto px-4 mb-6 pt-4">
          <CampaignHeader
            campaign={activeCampaign}
            selectedProduct={selectedCampaignProduct}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4">
        {!activeCampaign && (
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            {/* Left Column - Product Images */}
            <div className="space-y-4">
              {/* Main Product Image */}
              <div className="aspect-square w-full bg-gray-100 rounded-lg overflow-hidden relative">
                {currentImages && currentImages.length > 0 ? (
                  <>
                    <img
                      src={getFullUrl(
                        currentImages[selectedImage] || currentImages[0],
                      )}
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
                        src={getFullUrl(image)}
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
                  </div>

                  {/* 🎁 Gift notice — highlighted so the buyer knows they'll
                      get a gift with this product */}
                  {productGifts && productGifts.length > 0 && (
                    <div className="flex items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3">
                      <div className="relative w-12 h-12 rounded-md overflow-hidden bg-white flex-shrink-0">
                        {productGifts[0].image ? (
                          <img
                            src={getFullUrl(productGifts[0].image)}
                            alt={productGifts[0].title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-amber-500">
                            <Gift className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-amber-800 flex items-center gap-1.5">
                          <Gift className="w-4 h-4 flex-shrink-0" />
                          {productGifts[0].required_quantity > 1
                            ? `Buy ${productGifts[0].required_quantity}, get ${productGifts[0].gift_quantity} gift${productGifts[0].gift_quantity > 1 ? "s" : ""}!`
                            : "Get a gift with this product!"}
                        </p>
                        <p className="text-xs text-amber-700 truncate">
                          {productGifts[0].title}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Color Options */}
                  {variants.some((v) =>
                    v.attributes?.some((attr) =>
                      attr.attribute_item_id?.item_name
                        ?.toLowerCase()
                        .includes("color"),
                    ),
                  ) && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Color</Label>
                      <div className="flex gap-2">
                        {variants
                          .filter((v) =>
                            v.attributes?.some((attr) =>
                              attr.attribute_item_id?.item_name
                                ?.toLowerCase()
                                .includes("color"),
                            ),
                          )
                          .map((variant) => {
                            const colorAttr = variant.attributes?.find((attr) =>
                              attr.attribute_item_id?.item_name
                                ?.toLowerCase()
                                .includes("color"),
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
                        const newQuantity = quantity + 1;
                        setQuantity(newQuantity);
                      }}
                      className="px-3 hover:bg-gray-100 transition-colors"
                    >
                      +
                    </Button>
                  </div>
                </div>
              )}

              {/* Available Variants */}
              {!activeCampaign && variants.length > 1 && (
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

                                <p className="font-semibold text-sm">
                                  {formatPrice(
                                    variant.special_price ||
                                      variant.regular_price,
                                  )}
                                </p>
                              </div>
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
                                  src={getFullUrl(item.product_id.images[0])}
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
                                      item.product_id.regular_price,
                                  )}
                                </span>
                                {item.product_id.special_price &&
                                  item.product_id.special_price <
                                    item.product_id.regular_price && (
                                    <span className="text-xs text-muted-foreground line-through">
                                      {formatPrice(
                                        item.product_id.regular_price,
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
                                0,
                              ),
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
                            0,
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
                                  0,
                                ) - currentPrice,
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
                {product.is_add_to_cart && (
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-fit border-2 border-amber-200 text-amber-600 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                    onClick={() => {
                      if (!selectedVariant?._id) {
                        toast.error("Please select a product variant");
                        return;
                      }

                      const { addItem, openCart } = useCartStore.getState();

                      // Map attributes to the correct format - only store IDs
                      const mappedAttributes = selectedVariant.attributes?.map(
                        (attr) => ({
                          attribute_id:
                            typeof attr.attribute_id === "string"
                              ? attr.attribute_id
                              : attr.attribute_id._id,
                          attribute_item_id:
                            typeof attr.attribute_item_id === "string"
                              ? attr.attribute_item_id
                              : attr.attribute_item_id._id,
                        }),
                      );

                      addItem({
                        product_variant_id: selectedVariant._id,
                        product_id: product._id,
                        quantity: quantity,
                        selected_attributes: mappedAttributes,
                      });

                      toast.success("Added to cart!");
                      openCart();
                    }}
                  >
                    <ShoppingCart className="w-5 h-5 " />
                    Add to Cart
                  </Button>
                )}
                <Button
                  size="lg"
                  className=" w-fit bg-gradient-to-br from-green-400 to-emerald-700 hover:from-green-700 hover:to-emerald-700 border-1 text-white cursor-pointer"
                  onClick={() => {
                    // Scroll to order form
                    const orderSection =
                      document.getElementById("order-form-section");
                    orderSection?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <ShoppingBagIcon className="w-5 h-5 " />
                  Order Now
                </Button>
              </div>

              {/* Social Sharing */}
              <div className="flex items-center gap-3 pt-4">
                <span className="text-sm text-muted-foreground">Share:</span>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-10 h-10 p-0 hover:bg-green-50"
                    onClick={() => {
                      const productUrl = `${window.location.origin}/products/${product.slug}`;
                      const message = `Check out this product: ${
                        product.title
                      } - ${formatPrice(currentPrice)}\n${productUrl}`;
                      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
                        message,
                      )}`;
                      window.open(whatsappUrl, "_blank");
                    }}
                    title="Share on WhatsApp"
                  >
                    <svg
                      width="800px"
                      height="800px"
                      viewBox="0 0 32 32"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M16 31C23.732 31 30 24.732 30 17C30 9.26801 23.732 3 16 3C8.26801 3 2 9.26801 2 17C2 19.5109 2.661 21.8674 3.81847 23.905L2 31L9.31486 29.3038C11.3014 30.3854 13.5789 31 16 31ZM16 28.8462C22.5425 28.8462 27.8462 23.5425 27.8462 17C27.8462 10.4576 22.5425 5.15385 16 5.15385C9.45755 5.15385 4.15385 10.4576 4.15385 17C4.15385 19.5261 4.9445 21.8675 6.29184 23.7902L5.23077 27.7692L9.27993 26.7569C11.1894 28.0746 13.5046 28.8462 16 28.8462Z"
                        fill="#BFC8D0"
                      />
                      <path
                        d="M28 16C28 22.6274 22.6274 28 16 28C13.4722 28 11.1269 27.2184 9.19266 25.8837L5.09091 26.9091L6.16576 22.8784C4.80092 20.9307 4 18.5589 4 16C4 9.37258 9.37258 4 16 4C22.6274 4 28 9.37258 28 16Z"
                        fill="url(#paint0_linear_87_7264)"
                      />
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M16 30C23.732 30 30 23.732 30 16C30 8.26801 23.732 2 16 2C8.26801 2 2 8.26801 2 16C2 18.5109 2.661 20.8674 3.81847 22.905L2 30L9.31486 28.3038C11.3014 29.3854 13.5789 30 16 30ZM16 27.8462C22.5425 27.8462 27.8462 22.5425 27.8462 16C27.8462 9.45755 22.5425 4.15385 16 4.15385C9.45755 4.15385 4.15385 9.45755 4.15385 16C4.15385 18.5261 4.9445 20.8675 6.29184 22.7902L5.23077 26.7692L9.27993 25.7569C11.1894 27.0746 13.5046 27.8462 16 27.8462Z"
                        fill="white"
                      />
                      <path
                        d="M12.5 9.49989C12.1672 8.83131 11.6565 8.8905 11.1407 8.8905C10.2188 8.8905 8.78125 9.99478 8.78125 12.05C8.78125 13.7343 9.52345 15.578 12.0244 18.3361C14.438 20.9979 17.6094 22.3748 20.2422 22.3279C22.875 22.2811 23.4167 20.0154 23.4167 19.2503C23.4167 18.9112 23.2062 18.742 23.0613 18.696C22.1641 18.2654 20.5093 17.4631 20.1328 17.3124C19.7563 17.1617 19.5597 17.3656 19.4375 17.4765C19.0961 17.8018 18.4193 18.7608 18.1875 18.9765C17.9558 19.1922 17.6103 19.083 17.4665 19.0015C16.9374 18.7892 15.5029 18.1511 14.3595 17.0426C12.9453 15.6718 12.8623 15.2001 12.5959 14.7803C12.3828 14.4444 12.5392 14.2384 12.6172 14.1483C12.9219 13.7968 13.3426 13.254 13.5313 12.9843C13.7199 12.7145 13.5702 12.305 13.4803 12.05C13.0938 10.953 12.7663 10.0347 12.5 9.49989Z"
                        fill="white"
                      />
                      <defs>
                        <linearGradient
                          id="paint0_linear_87_7264"
                          x1="26.5"
                          y1="7"
                          x2="4"
                          y2="28"
                          gradientUnits="userSpaceOnUse"
                        >
                          <stop stopColor="#5BD066" />
                          <stop offset="1" stopColor="#27B43E" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-10 h-10 p-0 hover:bg-blue-50"
                    onClick={() => {
                      const productUrl = `${window.location.origin}/products/${product.slug}`;
                      const messengerUrl = `https://www.facebook.com/dialog/send?link=${encodeURIComponent(
                        productUrl,
                      )}&app_id=YOUR_APP_ID&redirect_uri=${encodeURIComponent(
                        productUrl,
                      )}`;
                      window.open(messengerUrl, "_blank");
                    }}
                    title="Share on Messenger"
                  >
                    <MessageCircle className="w-5 h-5 text-blue-600" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-10 h-10 p-0 hover:bg-gray-100"
                    onClick={async () => {
                      const productUrl = `${window.location.origin}/products/${product.slug}`;
                      if (navigator.share) {
                        navigator
                          .share({
                            title: product.title,
                            text: `Check out this product: ${
                              product.title
                            } - ${formatPrice(currentPrice)}`,
                            url: productUrl,
                          })
                          .catch((error) =>
                            console.log("Error sharing:", error),
                          );
                      } else {
                        // Use robust clipboard helper with fallback
                        await copyToClipboard(productUrl);
                      }
                    }}
                    title="Share or Copy Link"
                  >
                    <Share className="w-5 h-5" />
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
                    <div className="w-8 h-8 bg-[#333333]/60 rounded flex items-center justify-center">
                      <ClipboardMinus className="w-4 h-4 text-white" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      Product Description
                    </h2>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  {/* Short Description Section */}
                  {product.short_description && (
                    <div className="mb-6">
                      <div className="bg-gray-50 rounded p-4 border-l-4 border-blue-500">
                        <div
                          className={`text-gray-700 text-base leading-relaxed ${
                            /[\u0980-\u09FF]/.test(product.short_description)
                              ? "font-bengali"
                              : "font-english"
                          }`}
                          dangerouslySetInnerHTML={{
                            __html: product.short_description,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Long Description Section */}
                  {product.long_description ? (
                    <div>
                      {/* {product.short_description && (
                        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                          Full Description
                        </h3>
                      )} */}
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
                    </div>
                  ) : !product.short_description ? (
                    <div className="bg-gray-50 rounded-lg p-6 border-l-4 border-blue-500">
                      <div className="text-gray-600 text-base italic font-english">
                        No detailed description available for this product.
                      </div>
                    </div>
                  ) : null}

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
            onDeliveryAmountChange={setCourierFee}
            onQuantityChange={handleQuantityChange}
            campaign={activeCampaign}
            selectedCampaignProduct={selectedCampaignProduct}
            currentProductSlug={product.slug}
            onCampaignProductSelect={handleCampaignProductSelection}
            productGifts={
              productGifts?.map((gift) => ({
                ...gift,
                selected_variant_id:
                  productGiftVariantMap[gift.source_product_id] ||
                  gift.variants?.[0]?.variant_id,
              })) ?? null
            }
            onProductGiftVariantSelect={(sourceId, variantId) =>
              setProductGiftVariantMap((prev) => ({
                ...prev,
                [sourceId]: variantId,
              }))
            }
            // Coupon props
            couponInput={couponInput}
            setCouponInput={setCouponInput}
            onValidateCoupon={validateCoupon}
            onRemoveCoupon={removeCoupon}
            appliedCoupon={appliedCoupon}
            couponLoading={couponLoading}
            couponError={couponError}
            discountedSubtotal={discountedSubtotal}
            finalTotal={finalTotal}
            // Offer props
            appliedOffer={appliedOffer}
            onRemoveOffer={removeOffer}
            offerDiscountAmount={offerDiscount}
            currentProductId={product._id}
            // Spin & Win reward (server-evaluated)
            spinReward={spinReward}
            productPaymentOption={product.payment_option}
            productPartialPaymentAmount={product.partial_payment_amount}
          />
        </div>
      </div>
    </div>
  );
}
