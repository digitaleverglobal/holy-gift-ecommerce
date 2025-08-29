// lib/api/client/purchase.api.ts
import api from "@/lib/api";
import {
  CreatePurchaseData,
  Purchase,
  UpdatePurchaseData,
} from "../../types/purchase.types";

// Purchase APIs (Client-side mutations)
export const createPurchase = async (
  data: CreatePurchaseData
): Promise<{ success: boolean; data: Purchase }> => {
  const response = await api.post("/purchase", data);
  return response.data;
};

export const updatePurchase = async (
  id: string,
  data: UpdatePurchaseData
): Promise<{ success: boolean; data: Purchase }> => {
  const response = await api.put(`/purchase/${id}`, data);
  return response.data;
};

export const deletePurchase = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/purchase/${id}`);
  return response.data;
};

// Product Variants API (Client-side query)
// export const getProductVariants = async (
//   page: number = 1,
//   limit: number = 10,
//   sort: string = "created_at",
//   order: "asc" | "desc" = "desc",
//   productId?: string
// ): Promise<ProductVariantsResponse> => {
//   const params = new URLSearchParams({
//     page: page.toString(),
//     limit: limit.toString(),
//     sort,
//     order,
//   });

//   if (productId) {
//     params.append("product_id", productId);
//   }

//   const response = await api.get(`/products/variants?${params.toString()}`);
//   return response.data;
// };
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

class ApiClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  async get(endpoint: string) {
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }
}

// Product Variants API Types
export interface ProductVariant {
  _id: string;
  product_id: {
    _id: string;
    title: string;
    category_id: string;
    brand: string;
    SKU: string;
  };
  SKU: string;
  regular_price: number;
  special_price: number;
  unit_price: number;
  stock: string;
  variant_type: "base" | "variant";
  variant_wise_image: string[];
  product_unit: string;
  created_at: string;
  updated_at: string;
}

export interface ProductVariantsResponse {
  success: boolean;
  data: {
    variants: ProductVariant[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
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

export const getProductVariants = async (
  page = 1,
  limit = 50,
  sort = "created_at",
  order: "asc" | "desc" = "desc",
  productId?: string,
  search?: string
): Promise<ProductVariantsResponse> => {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
    sort,
    order,
  });

  if (productId) {
    params.append("product_id", productId);
  }

  if (search) {
    params.append("search", search);
  }

  const response = await api.get(`/products/variants?${params.toString()}`);
  console.log(response);
  return response.data;
};

// Transform API response to match component interface
// export const transformVariantsToProducts = (variants: ProductVariant[]) => {
//   return variants
//     .filter(
//       (variant) =>
//         variant.variant_type === "variant" && Number.parseInt(variant.stock) > 0
//     ) // Only sellable variants
//     .map((variant) => ({
//       id: variant._id,
//       name: `${variant.product_id.title} - ${variant.SKU.split("-")
//         .slice(1)
//         .join("-")}`,
//       image:
//         variant.variant_wise_image[0] || "/placeholder.svg?height=60&width=60",
//       sku: variant.SKU,
//       category: variant.product_id.category_id,
//       brand: variant.product_id.brand,
//       variation: variant.variant_type,
//       price: variant.unit_price,
//       stock: Number.parseInt(variant.stock),
//       product_title: variant.product_id.title,
//       variant_type: variant.variant_type,
//       product_unit: variant.product_unit,
//       regular_price: variant.regular_price,
//       special_price: variant.special_price,
//     }));
// };
