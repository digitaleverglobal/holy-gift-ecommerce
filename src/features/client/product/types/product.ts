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

export interface IOrderFormData {
  userName: string;
  phoneNumber: string;
  address: string;
  district: string;
  thana: string;
  areaVillage: string;
  courierOption: string;
  paymentMethod: string;
  agreeToTerms: boolean;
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
}
