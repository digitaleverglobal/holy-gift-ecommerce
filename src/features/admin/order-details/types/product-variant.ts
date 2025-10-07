// Shared interfaces for product variants across order details components

export interface IProductVariantForModal {
  _id: string;
  product_id: string;
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: number;
  image_url?: string[];
  barcode?: string;
  unit_price: number;
  product_unit: string;
  shipping_weight?: number;
  variant_type: "base" | "variant";
  product?: {
    _id: string;
    title: string;
    description?: string;
    category?: string;
    brand?: string;
    images?: string[];
  };
}

export interface IProductVariantResponse extends IProductVariantForModal {
  // This interface matches what the server returns
  // Currently identical to IProductVariantForModal
}

// Helper function to get effective price (special price if available, otherwise regular price)
export const getEffectivePrice = (variant: IProductVariantForModal): number => {
  return variant.special_price && variant.special_price > 0
    ? variant.special_price
    : variant.regular_price;
};

// Helper function to get product image
export const getProductImage = (variant: IProductVariantForModal): string => {
  // First try variant-specific images
  if (
    variant.image_url &&
    Array.isArray(variant.image_url) &&
    variant.image_url.length > 0
  ) {
    const imageUrl = variant.image_url[0];
    // Check if it's a full URL or relative path
    if (imageUrl.startsWith("http") || imageUrl.startsWith("/")) {
      return imageUrl;
    }
    // If it's just a filename, prepend with a base path
    return `/images/products/${imageUrl}`;
  }

  // Then try product images
  if (
    variant.product?.images &&
    Array.isArray(variant.product.images) &&
    variant.product.images.length > 0
  ) {
    const imageUrl = variant.product.images[0];
    // Check if it's a full URL or relative path
    if (imageUrl.startsWith("http") || imageUrl.startsWith("/")) {
      return imageUrl;
    }
    // If it's just a filename, prepend with a base path
    return `/images/products/${imageUrl}`;
  }

  // Final fallback
  return "/placeholder.svg";
};

// Helper function to get product display name
export const getProductDisplayName = (
  variant: IProductVariantForModal
): string => {
  return variant.product?.title || `Product ${variant.SKU}`;
};
