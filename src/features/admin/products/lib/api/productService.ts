import api from "@/lib/api";
import {
  Product,
  ProductsResponse,
  ProductSummaryResponse,
  CreateProductData,
  UpdateProductData,
  ProductVariant,
  ProductVariantsResponse,
  VariantAttributeData,
  VariantAttributesResponse,
  CreateProductVariantsData,
  CreateVariantsResponse,
  UpdateVariantData,
} from "../../types/products.types";

// Product APIs
export const getProducts = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
  category_id?: string;
  brand?: string;
  type?: string;
}): Promise<ProductsResponse> => {
  const response = await api.get("/products", { params });
  return response.data;
};

export const getProductsSummary = async (): Promise<ProductSummaryResponse> => {
  const response = await api.get("/products?summary=true");
  return response.data;
};

export const getProduct = async (
  id: string
): Promise<{ success: boolean; data: Product }> => {
  const response = await api.get(`/products/${id}`);
  return response.data;
};

export const getProductBySlug = async (
  slug: string
): Promise<{ success: boolean; data: Product }> => {
  try {
    // First try to get by slug, searching through products
    const response = await api.get(`/products`, {
      params: {
        search: slug,
        limit: 50,
        status: "active",
      },
    });

    if (response.data.success && response.data.data.products.length > 0) {
      const product = response.data.data.products.find(
        (p: Product) => p.slug === slug
      );
      if (product) {
        return { success: true, data: product };
      }
    }

    // If no products found with search, try getting all products to see what exists
    const allProductsResponse = await api.get(`/products`, {
      params: {
        limit: 50,
        status: "active",
      },
    });

    if (
      allProductsResponse.data.success &&
      allProductsResponse.data.data.products.length > 0
    ) {
      // Try to find the product by slug in all products
      const product = allProductsResponse.data.data.products.find(
        (p: Product) => p.slug === slug
      );
      if (product) {
        return { success: true, data: product };
      }
    }

    // If not found by slug, try by ID (if it looks like an ObjectId)
    if (slug.match(/^[0-9a-fA-F]{24}$/)) {
      const directResponse = await api.get(`/products/${slug}`);
      return directResponse.data;
    }

    throw new Error("Product not found");
  } catch (error) {
    console.error("Error fetching product:", error);
    throw error;
  }
};

export const getProductsForCombo = async (params?: {
  search?: string;
  limit?: number;
  excludeId?: string;
}): Promise<ProductsResponse> => {
  const response = await api.get("/products", {
    params: {
      ...params,
      type: "single",
      status: "active",
    },
  });
  return response.data;
};

// New function to get variants for combo selection
export const getVariantsForCombo = async (params?: {
  search?: string;
  limit?: number;
  excludeId?: string;
}): Promise<{
  success: boolean;
  data: {
    variants: Array<{
      _id: string;
      SKU: string;
      regular_price: number;
      special_price?: number;
      stock: number;
      variant_type: string;
      barcode?: string;
      product_id: {
        _id: string;
        title: string;
        SKU: string;
        images?: string[];
        slug?: string;
      };
      display_name: string;
    }>;
    total: number;
    limit: number;
    showing: number;
  };
}> => {
  const response = await api.get("/products/variants/for-combo", {
    params,
  });
  return response.data;
};

export const getProductsForSearch = async (params?: {
  limit?: number;
  status?: string;
  search?: string;
  category_id?: string;
  type?: string;
}): Promise<ProductsResponse> => {
  const queryObj: Record<string, any> = {
    limit: 100,
    status: "active",
    ...params,
  };

  const searchParams = new URLSearchParams();
  Object.entries(queryObj).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    searchParams.append(key, String(value));
  });

  const url = `/api/products${
    searchParams.toString() ? `?${searchParams.toString()}` : ""
  }`;
  const res = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to fetch products: ${res.status} ${res.statusText} ${text}`
    );
  }

  const data = await res.json();
  return data as ProductsResponse;
};

export const searchProducts = async (params?: {
  query?: string;
  limit?: number;
  status?: string;
  category_id?: string;
  type?: string;
  sort?: string;
  order?: "asc" | "desc";
}): Promise<ProductsResponse> => {
  const response = await api.get("/products", {
    params: {
      limit: 100,
      status: "active",
      search: params?.query,
      ...params,
    },
  });
  return response.data;
};

export const createProduct = async (
  data: CreateProductData
): Promise<{ success: boolean; data: Product }> => {
  const response = await api.post("/products", data);
  return response.data;
};

export const createComboProduct = async (
  data: CreateProductData & { combo_items: { product_id: string }[] }
): Promise<{ success: boolean; data: Product; combo_items: any[] }> => {
  const response = await api.post("/products/combos/create-combo", data);
  return response.data;
};

export const updateProduct = async (
  id: string,
  data: UpdateProductData
): Promise<{ success: boolean; data: Product }> => {
  const response = await api.put(`/products/${id}`, data);
  return response.data;
};

export const deleteProduct = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/products/${id}`);
  return response.data;
};

export const toggleProductStatus = async (
  id: string,
  status: "active" | "inactive"
): Promise<{ success: boolean; data: Product }> => {
  const response = await api.patch(`/products/${id}/status`, { status });
  return response.data;
};

// Check if a product is used as an offer product in any other product
export const checkProductUsedInOffer = async (
  productId: string
): Promise<{ success: boolean; data: { products: Product[] } }> => {
  const response = await api.get(`/products/check-offer-product/${productId}`);
  return response.data;
};

// Product Variants APIs
export const createProductVariants = async (
  data: CreateProductVariantsData
): Promise<CreateVariantsResponse> => {
  const response = await api.post("/products/variants", data);
  return response.data;
};

export const getProductVariants = async (
  productId: string,
  params?: {
    page?: number;
    limit?: number;
  }
): Promise<ProductVariantsResponse> => {
  const response = await api.get(`/products/${productId}/variants`, { params });
  return response.data;
};

export const getVariantAttributes = async (
  variantId: string,
  params?: {
    page?: number;
    limit?: number;
  }
): Promise<VariantAttributesResponse> => {
  // const response = await api.get(`/products/variants/${variantId}/attributes`, {
  //   params,
  // });
  const response = await fetch(
    `/api/products/variants/${variantId}/attributes`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
  const data = await response.json();
  console.log("ttttttttt", data);
  return data;
};

export const updateProductVariant = async (
  variantId: string,
  data: UpdateVariantData
): Promise<{ success: boolean; data: ProductVariant }> => {
  const response = await api.put(`/products/variants/${variantId}`, data);
  return response.data;
};

export const deleteProductVariant = async (
  variantId: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/products/variants/${variantId}`);
  return response.data;
};

// Variant Attributes APIs
export const updateVariantAttribute = async (
  variantAttributeId: string,
  data: {
    attribute_item_id: string;
  }
): Promise<{ success: boolean; data: VariantAttributeData }> => {
  const response = await api.put(
    `/products/variants/attributes/${variantAttributeId}`,
    data
  );
  return response.data;
};

// Product Combos APIs
export const getProductCombos = async (
  productId: string,
  params?: {
    page?: number;
    limit?: number;
  }
): Promise<{
  success: boolean;
  data: {
    combo_product: {
      _id: string;
      title: string;
      SKU: string;
      type: string;
    };
    combo_items: Array<{
      _id: string;
      combo_product_id: string;
      product_id: {
        _id: string;
        title: string;
        SKU: string;
        regular_price: number;
        special_price?: number;
      };
      created_at: string;
      updated_at: string;
    }>;
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}> => {
  const response = await api.get(`/products/${productId}/combos`, { params });
  return response.data;
};

// Update combo items for a product
export const updateComboItems = async (
  comboProductId: string,
  comboItems: { product_id: string }[]
): Promise<{
  success: boolean;
  data: {
    message: string;
    combo_items: any[];
  };
}> => {
  const response = await api.put(`/products/combos/update-combo`, {
    combo_product_id: comboProductId,
    combo_items: comboItems,
  });
  return response.data;
};

// Create individual combo item
export const createComboItem = async (data: {
  combo_product_id: string;
  product_id: string;
}): Promise<{ success: boolean; data: any }> => {
  const response = await api.post("/products/combos", data);
  return response.data;
};

// Delete combo item
export const deleteComboItem = async (
  comboItemId: string
): Promise<{ success: boolean; data: { message: string } }> => {
  const response = await api.delete(`/products/combos/${comboItemId}`);
  return response.data;
};
