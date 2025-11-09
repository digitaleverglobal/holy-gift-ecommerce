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
}
