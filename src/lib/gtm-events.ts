import { sendGTMEvent } from "@next/third-parties/google";

/**
 * Track when a product is selected/viewed
 * @param product - The product being viewed
 * @param variant - The selected variant (if any)
 * @param campaign - The active campaign (if any)
 */
export const trackProductView = (
  product: any,
  variant?: any,
  campaign?: any
) => {
  try {
    const item = {
      item_id: variant?.SKU || product.SKU || product._id,
      item_name: product.title,
      item_brand:
        typeof product.brand_id === "object"
          ? product.brand_id?.title
          : undefined,
      item_category:
        typeof product.category_id === "object"
          ? product.category_id?.title
          : undefined,
      price:
        variant?.special_price ||
        variant?.regular_price ||
        product.regular_price,
      quantity: 1,
      item_variant:
        variant?.attributes
          ?.map((attr: any) => attr.attribute_item_id?.item_name)
          .join(", ") || undefined,
      discount: variant
        ? variant.regular_price -
          (variant.special_price || variant.regular_price)
        : product.regular_price -
          (product.special_price || product.regular_price),
    };

    // Add campaign information if available
    // if (campaign) {
    //   sendGTMEvent({
    //     event: "select_item",
    //     item_list_id: `campaign_${campaign._id}`,
    //     item_list_name: campaign.titles?.[0] || "Campaign Products",
    //     items: [item],
    //   });
    // } else {
    sendGTMEvent({
      event: "select_item",
      item_list_id: "product_detail",
      item_list_name: "Product Detail",
      items: [item],
    });
    // }

    console.log("GTM Event - select_item:", { item, campaign: !!campaign });
  } catch (error) {
    console.error("Error tracking product view:", error);
  }
};

/**
 * Track a purchase event
 * @param orderData - The order information
 * @param product - The product being purchased
 * @param variant - The selected variant
 * @param totalPrice - Total price before delivery
 * @param deliveryFee - Delivery/shipping fee
 * @param coupon - Applied coupon (if any)
 */
export const trackPurchase = ({
  orderData,
  product,
  variant,
  totalPrice,
  deliveryFee,
  coupon,
  transactionId,
}: {
  orderData: any;
  product: any;
  variant: any;
  totalPrice: number;
  deliveryFee: number;
  coupon?: any;
  transactionId: string;
}) => {
  try {
    const quantity = orderData.quantity || 1;
    const unitPrice =
      variant?.special_price || variant?.regular_price || product.regular_price;
    const discount = variant
      ? variant.regular_price - (variant.special_price || variant.regular_price)
      : product.regular_price -
        (product.special_price || product.regular_price);

    const item = {
      item_id: variant?.SKU || product.SKU || product._id,
      item_name: product.title,
      item_brand:
        typeof product.brand_id === "object"
          ? product.brand_id?.title
          : undefined,
      item_category:
        typeof product.category_id === "object"
          ? product.category_id?.title
          : undefined,
      price: unitPrice,
      quantity: quantity,
      item_variant:
        variant?.attributes
          ?.map((attr: any) => attr.attribute_item_id?.item_name)
          .join(", ") || undefined,
      discount: discount * quantity,
      coupon: coupon?.code || undefined,
    };

    // Calculate total value (sum of price * quantity for all items, excluding shipping)
    const value = unitPrice * quantity;

    sendGTMEvent({
      event: "purchase",
      transaction_id: transactionId,
      value: value,
      currency: "BDT",
      shipping: deliveryFee,
      coupon: coupon?.code || undefined,
      customer_type: orderData.customer_type || undefined,
      items: [item],
    });

    console.log("GTM Event - purchase:", {
      transaction_id: transactionId,
      value,
      shipping: deliveryFee,
      item,
    });
  } catch (error) {
    console.error("Error tracking purchase:", error);
  }
};

/**
 * Track when user starts filling order form (begin_checkout)
 * @param product - The product
 * @param variant - The selected variant
 * @param quantity - Product quantity
 * @param totalPrice - Total price
 */
export const trackBeginCheckout = (
  product: any,
  variant: any,
  quantity: number,
  totalPrice: number
) => {
  try {
    const unitPrice =
      variant?.special_price || variant?.regular_price || product.regular_price;
    const discount = variant
      ? variant.regular_price - (variant.special_price || variant.regular_price)
      : product.regular_price -
        (product.special_price || product.regular_price);

    const item = {
      item_id: variant?.SKU || product.SKU || product._id,
      item_name: product.title,
      item_brand:
        typeof product.brand_id === "object"
          ? product.brand_id?.title
          : undefined,
      item_category:
        typeof product.category_id === "object"
          ? product.category_id?.title
          : undefined,
      price: unitPrice,
      quantity: quantity,
      item_variant:
        variant?.attributes
          ?.map((attr: any) => attr.attribute_item_id?.item_name)
          .join(", ") || undefined,
      discount: discount * quantity,
    };

    sendGTMEvent({
      event: "begin_checkout",
      currency: "BDT",
      value: totalPrice,
      items: [item],
    });

    console.log("GTM Event - begin_checkout:", { value: totalPrice, item });
  } catch (error) {
    console.error("Error tracking begin checkout:", error);
  }
};

/**
 * Track when user adds payment info
 * @param paymentMethod - Selected payment method
 * @param product - The product
 * @param variant - The selected variant
 * @param quantity - Product quantity
 * @param totalPrice - Total price
 */
export const trackAddPaymentInfo = (
  paymentMethod: string,
  product: any,
  variant: any,
  quantity: number,
  totalPrice: number
) => {
  try {
    const unitPrice =
      variant?.special_price || variant?.regular_price || product.regular_price;

    const item = {
      item_id: variant?.SKU || product.SKU || product._id,
      item_name: product.title,
      price: unitPrice,
      quantity: quantity,
    };

    sendGTMEvent({
      event: "add_payment_info",
      currency: "BDT",
      value: totalPrice,
      payment_type: paymentMethod,
      items: [item],
    });

    console.log("GTM Event - add_payment_info:", {
      payment_type: paymentMethod,
    });
  } catch (error) {
    console.error("Error tracking payment info:", error);
  }
};
