import mongoose from "mongoose";

export interface Product {
  _id: string;
  title: string;
  category_id: string;
  brand: string;
  SKU: string;
  images?: string[];
  type?: "single" | "combo" | "raw-material";
}

export interface ProductVariant {
  _id: string;
  product_id: Product;
  SKU: string;
  regular_price: number;
  special_price: number;
  unit_price?: number;
  stock: number;
  variant_type: "base" | "variant";
  image_url: string[];
  product_unit?: string;
  created_at: string;
  updated_at: string;
  __v?: number;
}

export interface CartItemType {
  id: string;
  variant: ProductVariant;
  quantity: number;
  discount: number;
  subtotal: number;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProductVariantsResponse {
  success: boolean;
  data: {
    variants: ProductVariant[];
    pagination: PaginationInfo;
    filters: {
      product_id: string | null;
      variant_type: string | null;
      min_price: number | null;
      max_price: number | null;
      min_stock: number | null;
      max_stock: number | null;
      has_sale: boolean | null;
    };
  };
  timestamp: string;
}

export interface POSPageProps {
  variantsData: ProductVariantsResponse["data"];
}

export interface IPOSSession extends Document {
  _id: mongoose.Types.ObjectId;
  opened_by: mongoose.Types.ObjectId; // কোন Staff ওপেন করেছে
  closed_by?: mongoose.Types.ObjectId; // কে ক্লোজ করেছে

  opening_cash: number; // শিফট শুরুর সময় ক্যাশ
  closing_cash?: number; // শিফট শেষে ক্যাশ
  expected_closing_cash?: number; // সিস্টেম ক্যালকুলেটেড ক্যাশ

  start_time: Date; // শিফট শুরু
  end_time?: Date; // শিফট শেষ

  status: "open" | "closed"; // সেশন স্ট্যাটাস

  notes?: string; // অতিরিক্ত নোট
}
