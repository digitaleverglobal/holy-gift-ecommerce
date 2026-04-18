import {
  CheckCircle,
  CreditCard,
  Smartphone,
  Truck,
  XCircle,
} from "lucide-react";

// Constants
export const GATEWAY_TYPES = {
  bkash: { icon: Smartphone, color: "text-purple-500", name: "bKash" },
  sslcommerz: { icon: CreditCard, color: "text-blue-500", name: "SSLCommerz" },
  cod: { icon: Truck, color: "text-green-500", name: "Cash on Delivery" },
} as const;

export const CHARGE_OPTIONS = [
  {
    value: "full_payment",
    label: "Full Payment",
    description: "Customer pays the full amount",
  },
  {
    value: "delivery_charge_only",
    label: "Delivery Charge Only",
    description: "Customer pays only delivery charges",
  },
  {
    value: "percentage",
    label: "Percentage",
    description: "Customer pays a percentage of the total",
  },
  {
    value: "fixed_amount",
    label: "Fixed Amount",
    description: "Customer pays a fixed amount",
  },
] as const;

export const STATUS_CONFIG = {
  active: {
    variant: "default" as const,
    className: "bg-green-100 text-green-800",
    icon: CheckCircle,
  },
  inactive: {
    variant: "secondary" as const,
    className: "bg-gray-100 text-gray-800",
    icon: XCircle,
  },
} as const;
