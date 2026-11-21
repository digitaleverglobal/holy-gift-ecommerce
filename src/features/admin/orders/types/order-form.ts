import { z } from "zod";

// Form validation schema
export const orderSchema = z.object({
  // Customer Information
  mobile: z.string().min(11, "Mobile number must be at least 11 digits"),
  alternativeNumber: z.string().optional(),
  name: z.string().min(1, "Name is required"),
  email: z.string().optional(),
  address: z.string().min(1, "Address is required"),
  district: z.string().optional(),
  thana: z.string().optional(),
  orderSource: z.string().optional(),
  orderTag: z.string().optional(),
  customerTag: z.string().optional(),
  totalOrders: z.number().optional(),
  completedOrders: z.number().optional(),

  // Products
  products: z
    .array(
      z.object({
        productId: z.string().min(1, "Product variant is required"),
        variantId: z.string().min(1, "Product variant is required"),
        name: z.string(),
        image: z.string().optional(),
        variation: z.string().optional(),
        sku: z.string(),
        quantity: z.number().min(1, "Quantity must be greater than 0"),
        unitPrice: z.number().min(0, "Price must be positive"),
        discount: z.number().min(0).optional(),
        discountType: z.enum(["amount", "percentage"]).optional(),
        subtotal: z.number().optional(),
        attributes: z
          .array(
            z.object({
              _id: z.string(),
              attribute_name: z.string(),
              item_name: z.string(),
            })
          )
          .optional(),
      })
    )
    .min(1, "At least one product is required"),

  // Order Details
  attachment: z.any().optional(),
  orderStatus: z.string().min(1, "Order status is required"),
  orderNote: z.string().optional(),
  staffNote: z.string().optional(),
  packingNote: z.string().optional(),
  // Saved as a "courier_note"; shown/sent from the order details page
  courierNote: z.string().max(500, "Maximum 500 characters").optional(),

  // Summary
  date: z.string().min(1, "Date is required"),
  referenceNo: z.string().optional(),
  subtotal: z.number().optional(),
  discountAmount: z.number().min(0).optional(),
  discountType: z.enum(["amount", "percentage"]).optional(),
  afterDiscount: z.number().optional(),
  shipping: z.number().min(0).optional(),
  grandTotal: z.number().optional(),
  advancePayment: z.number().min(0).optional(),
  due: z.number().optional(),
  courierChargedToMe: z.number().optional(),

  // Coupon
  couponCode: z.string().optional(),
  couponAmount: z.number().min(0).optional(),
  couponType: z.enum(["percentage", "amount"]).optional(),

  // Payments
  payments: z
    .array(
      z.object({
        id: z.string(),
        amount: z.number().min(0),
        payment_method: z.string(),
        note: z.string().optional(),
        date: z.string(),
      })
    )
    .optional(),
});

export type OrderFormData = z.infer<typeof orderSchema>;

export interface Product {
  _id: string;
  name: string;
  price: number;
  stock: number;
}

export interface ProductVariant {
  _id: string;
  product_id: {
    _id: string;
    title: string;
    category_id: string;
    brand: string;
    SKU: string;
    images: string[];
  };
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: number;
  image_url?: string[];
  barcode?: string;
  variant_type: "base" | "variant";
  created_at: Date;
  updated_at: Date;
}

export interface OrderSource {
  _id: string;
  name: string;
}

export interface Tag {
  _id: string;
  name: string;
}
