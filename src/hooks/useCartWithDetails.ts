"use client";

import { useState, useEffect, useRef } from "react";
import { useCartStore } from "@/store/cart-store";

export interface CartItemAttribute {
  attribute_id: string;
  attribute_item_id: string;
  attribute_name?: string;
  item_name?: string;
}

export interface CartProductDetails {
  _id: string;
  title: string;
  slug: string;
  images: string[];
  regular_price: number;
  special_price?: number;
  is_add_to_cart: boolean;
  payment_option?: "full-payment" | "partial-payment" | "no-payment";
  partial_payment_amount?: number;
  // 🎁 Optional product gift configured in admin
  gift_product?: {
    product_id: string | { _id: string; title: string; images?: string[] };
    variant_ids: string[];
    price: number;
    required_quantity?: number;
    gift_quantity?: number;
  } | null;
}

export interface CartItemWithDetails {
  product_variant_id: string;
  product_id: CartProductDetails;
  quantity: number;
  selected_attributes?: CartItemAttribute[];
  variant_price?: number;
  variant_special_price?: number;
  variant_image?: string;
}

export function useCartWithDetails() {
  const { items: cartItems, sessionId } = useCartStore();
  const [itemsWithDetails, setItemsWithDetails] = useState<
    CartItemWithDetails[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchedItemsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const fetchCartDetails = async () => {
      if (cartItems.length === 0) {
        setItemsWithDetails([]);
        fetchedItemsRef.current.clear();
        setLoading(false);
        return;
      }

      try {
        // Only show loading on initial load
        if (fetchedItemsRef.current.size === 0) {
          setLoading(true);
        }
        setError(null);

        // Check which items need to be fetched
        const itemsToFetch = cartItems.filter(
          item => !fetchedItemsRef.current.has(item.product_variant_id)
        );

        // If only quantities changed, just update quantities without refetching
        if (itemsToFetch.length === 0) {
          setItemsWithDetails(prev => 
            prev.map(item => {
              const cartItem = cartItems.find(ci => ci.product_variant_id === item.product_variant_id);
              return cartItem ? { ...item, quantity: cartItem.quantity } : item;
            }).filter(item => 
              cartItems.some(ci => ci.product_variant_id === item.product_variant_id)
            )
          );
          setLoading(false);
          return;
        }

        // Fetch details only for new items
        const itemDetailsPromises = itemsToFetch.map(async (cartItem) => {
          try {
            // Fetch product details
            const productResponse = await fetch(`/api/admin/products/${cartItem.product_id}`);
            const productData = await productResponse.json();

            // Fetch variant details
            const variantResponse = await fetch(`/api/products/variants/${cartItem.product_variant_id}`);
            const variantData = await variantResponse.json();

            if (!productData.success || !variantData.success) {
              console.error("Failed to fetch product or variant details");
              return null;
            }

            const product = productData.data;
            const variant = variantData.data;

            // Fetch variant attributes if they exist
            let attributes: any[] = [];
            if (cartItem.selected_attributes && cartItem.selected_attributes.length > 0) {
              const attrResponse = await fetch(
                `/api/admin/products/variants/${cartItem.product_variant_id}/attributes`
              );
              const attrData = await attrResponse.json();
              attributes = attrData.data?.attributes || [];
            }

            // Mark as fetched
            fetchedItemsRef.current.add(cartItem.product_variant_id);

            return {
              product_variant_id: cartItem.product_variant_id,
              product_id: {
                _id: product._id,
                title: product.title,
                slug: product.slug,
                images: product.images,
                regular_price: product.regular_price,
                special_price: product.special_price,
                is_add_to_cart: product.is_add_to_cart,
                payment_option: product.payment_option,
                partial_payment_amount: product.partial_payment_amount,
                gift_product: product.gift_product ?? null,
              },
              quantity: cartItem.quantity,
              variant_price: variant.regular_price,
              variant_special_price: variant.special_price,
              variant_image: variant.image_url?.[0],
              selected_attributes: attributes.map((attr: any) => ({
                attribute_id: attr.attribute_id?._id || attr.attribute_id,
                attribute_item_id: attr.attribute_item_id?._id || attr.attribute_item_id,
                attribute_name: attr.attribute_id?.attribute_name,
                item_name: attr.attribute_item_id?.item_name,
              })),
            };
          } catch (error) {
            console.error(`Error fetching details for item ${cartItem.product_variant_id}:`, error);
            return null;
          }
        });

        const newItemsWithDetails = await Promise.all(itemDetailsPromises);
        const validNewItems = newItemsWithDetails.filter((item): item is CartItemWithDetails => item !== null);

        // Merge new items with existing items and update quantities
        setItemsWithDetails(prev => {
          const merged = [...prev];
          
          // Add new items
          validNewItems.forEach(newItem => {
            if (!merged.some(item => item.product_variant_id === newItem.product_variant_id)) {
              merged.push(newItem);
            }
          });

          // Update quantities and remove items no longer in cart
          return merged
            .map(item => {
              const cartItem = cartItems.find(ci => ci.product_variant_id === item.product_variant_id);
              return cartItem ? { ...item, quantity: cartItem.quantity } : null;
            })
            .filter((item): item is CartItemWithDetails => item !== null);
        });

        // Clean up fetchedItems ref for removed items
        const currentVariantIds = new Set(cartItems.map(item => item.product_variant_id));
        fetchedItemsRef.current = new Set(
          Array.from(fetchedItemsRef.current).filter(id => currentVariantIds.has(id))
        );

      } catch (err) {
        console.error("Error fetching cart details:", err);
        setError("Failed to load cart details");
        setItemsWithDetails([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCartDetails();
  }, [cartItems, sessionId]);

  const getTotal = () => {
    return itemsWithDetails.reduce((total, item) => {
      const price =
        item.variant_special_price ||
        item.variant_price ||
        item.product_id.special_price ||
        item.product_id.regular_price;
      return total + price * item.quantity;
    }, 0);
  };

  return {
    items: itemsWithDetails,
    loading,
    error,
    getTotal,
  };
}
