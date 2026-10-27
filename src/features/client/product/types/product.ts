import {
  ProductCampaign,
  ProductCampaignProduct,
} from "@/lib/api/product-campaigns";

export interface IProductVariant {
  id: string;
  size?: string;
  color?: string;
  price: number;
  stock: number;
  image: string;
}

export interface IProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  basePrice: number;
  images: string[];
  variants: IProductVariant[];
  rating: number;
  reviewCount: number;
  tags: string[];
}

export interface ICategory {
  id: string;
  title: string;
  slug: string;
  image: string;
  productCount: number;
}

// Order Form Related Types
export interface IDeliveryCharge {
  _id: string;
  location: "inside_dhaka" | "outside_dhaka";
  amount: number;
  refundable: boolean;
  status: "active" | "inactive";
}

export interface IPaymentGateway {
  title: string;
  description?: string;
  type: "cod" | "bkash" | "sslcommerz";
  charge_option?:
    | "full_payment"
    | "delivery_charge_only"
    | "percentage"
    | "fixed_amount";
  percentage_value?: number;
  fixed_amount?: number;
}

export interface ICustomerOffer {
  title: string;
  description?: string;
  offer_type: "percentage" | "value" | "free_delivery";
  value?: number; // optional for free_delivery
  validity?: number;
  expires_at?: Date;
  products: Array<{
    _id: string;
    title: string;
    slug: string;
    images?: string[];
    regular_price: number;
    special_price?: number;
  }>;
  source_product_id: string;
}

/** 🎁 A product-level gift (configured in admin) resolved for display. */
export interface ProductGiftDisplay {
  /** The product that must be bought for this gift to apply. */
  source_product_id: string;
  gift_product_id: string;
  price: number;
  /** Buy X … */
  required_quantity: number;
  /** … get Y gift units. */
  gift_quantity: number;
  title: string;
  image?: string;
  variants: { variant_id: string; sku?: string; label?: string }[];
  selected_variant_id?: string;
}

export interface IOrderFormData {
  userName: string;
  phoneNumber: string;
  email?: string;
  address: string;
  district: string;
  thana: string;
  courierOption: string;
  paymentMethod: string;
  agreeToTerms: boolean;
  notes?: string;
  coupon_code?: string;
  coupon_discount_amount?: number;
  applied_coupon?: {
    _id: string;
    coupon_code: string;
    description?: string;
    discount_type: "percentage" | "amount";
    coupon_amount: number;
    discount_amount: number;
    expiry_date: string;
    remaining_uses: number;
  };
  applied_offer?: ICustomerOffer;
}

/**
 * Server-evaluated Spin & Win reward for the current cart.
 * Mirrors the payload of POST /api/spin-and-win/reward — the client
 * never derives any of these numbers itself.
 */
export interface SpinRewardDisplay {
  reward_code: string;
  campaign_name: string;
  label: string;
  reward_type:
    | "percentage"
    | "fixed"
    | "free_product"
    | "free_shipping"
    | "none";
  is_applicable: boolean;
  discount_amount: number;
  free_delivery: boolean;
  min_order_value: number;
  amount_needed: number;
  expires_at?: string;
  product_id?: string;
  product_title?: string;
  message: string;
}

export interface IOrderFormProps {
  enhancedName: string;
  currentPrice: number;
  quantity: number;
  totalPrice: number;
  courierFee: number;
  orderForm: IOrderFormData;
  onOrderFormChange: (field: string, value: string | boolean) => void;
  onPlaceOrder: () => void;
  onQuantityChange?: (newQuantity: number) => void;
  campaign?: ProductCampaign | null;
  selectedCampaignProduct?: ProductCampaignProduct | null;
  // 🎁 Campaign gift product — fixed bonus line shown in the summary and
  // included in the order; the price is re-validated server-side. The
  // customer picks one of the giftable variants (e.g. M / XL / XXL).
  campaignGift?: {
    campaign_id: string;
    product_id: string;
    price: number;
    required_quantity?: number;
    gift_quantity?: number;
    title: string;
    image?: string;
    variants: { variant_id: string; sku?: string; label?: string }[];
    selected_variant_id?: string;
  } | null;
  // Fires when the customer picks a different gift variant.
  onGiftVariantSelect?: (variantId: string) => void;
  // 🎁 Product-level gifts — shown wherever the product is bought
  // (product pages + cart checkout); prices are re-validated server-side.
  productGifts?: ProductGiftDisplay[] | null;
  // Fires when the customer picks a different variant for a product gift.
  onProductGiftVariantSelect?: (
    sourceProductId: string,
    variantId: string,
  ) => void;
  currentProductSlug?: string;
  onCampaignProductSelect?: (product: ProductCampaignProduct) => void;
  // Coupon props
  couponInput?: string;
  setCouponInput?: (value: string) => void;
  onValidateCoupon?: () => void;
  onRemoveCoupon?: () => void;
  appliedCoupon?: any;
  couponLoading?: boolean;
  couponError?: string | null;
  discountedSubtotal?: number;
  finalTotal?: number;
  // Offer props
  appliedOffer?: ICustomerOffer | null;
  onRemoveOffer?: () => void;
  offerDiscountAmount?: number;
  currentProductId?: string;
  // Reports the effective delivery charge (global vs per-product, highest
  // wins, after free-delivery waivers) back to the host page whenever it
  // changes — used for order summaries / analytics outside the form.
  onDeliveryAmountChange?: (amount: number) => void;
  // 🎁 Spin & Win reward — every value is computed by the server and
  // passed straight through for display.
  spinReward?: SpinRewardDisplay | null;
  // Product payment configuration
  productPaymentOption?: "partial-payment" | "full-payment" | "no-payment";
  productPartialPaymentAmount?: number;
  // Checkout mode props (for cart items)
  isCheckoutMode?: boolean;
  cartItems?: any[];
  cartProductIds?: string; // Comma-separated product IDs for cart
  cartPaymentConfigs?: Array<{
    payment_option: string;
    partial_payment_amount: number;
    quantity: number;
    unit_price: number;
  }>;
}

export interface Product {
  _id: string;
  title: string;
  slug: string;
  regular_price: number;
  special_price?: number;
  is_campaigned_product: boolean;
  is_add_to_cart: boolean;
  delivery_charge_inside_dhaka?: number | null;
  delivery_charge_outside_dhaka?: number | null;
  images: string[];
  category_id:
    | {
        _id: string;
        title: string;
        slug: string;
      }
    | string;
  status: "active" | "inactive";
  created_at: string;
}

export interface ProductCardProps {
  product: Product;
  index: number;
  viewMode?: "grid" | "list";
}
