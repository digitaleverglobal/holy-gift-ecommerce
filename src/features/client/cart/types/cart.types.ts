export interface CartItemAttribute {
  attribute_id: string;
  attribute_item_id: string;
  attribute_name?: string;
  item_name?: string;
}

export interface CartProduct {
  _id: string;
  title: string;
  slug: string;
  images: string[];
  regular_price: number;
  special_price?: number;
  is_add_to_cart: boolean;
}

export interface CartItem {
  product_variant_id: string;
  product_id: CartProduct;
  quantity: number;
  selected_attributes?: CartItemAttribute[];
  variant_price?: number;
  variant_special_price?: number;
  variant_image?: string;
}

export interface Cart {
  _id?: string;
  customer_id?: string;
  session_id?: string;
  items: CartItem[];
  created_at?: Date;
  updated_at?: Date;
}

export interface AddToCartPayload {
  product_variant_id: string;
  product_id: string;
  quantity: number;
  session_id?: string;
  selected_attributes?: CartItemAttribute[];
}

export interface UpdateCartPayload {
  product_variant_id: string;
  quantity: number;
  session_id?: string;
}

export interface RemoveFromCartPayload {
  product_variant_id: string;
  session_id?: string;
}
