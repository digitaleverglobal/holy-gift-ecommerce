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
      id: variant?.SKU || product.SKU || product._id,
      item_id: variant?.SKU || product.SKU || product._id,
      item_name: product.title,
      currency: "BDT",
      price:
        variant?.special_price ||
        variant?.regular_price ||
        product.regular_price,
      item_category:
        typeof product.category_id === "object"
          ? product.category_id?.title
          : undefined,
      item_brand:
        typeof product.brand_id === "object"
          ? product.brand_id?.title
          : undefined,
      item_variant:
        variant?.attributes
          ?.map((attr: any) => attr.attribute_item_id?.item_name)
          .join(", ") || undefined,
      quantity: 1,
    };

    sendGTMEvent({
      event: "select_item",
      pageType: "product-detail",
      ecommerce: {
        item_list_id: campaign ? `campaign_${campaign._id}` : "product_detail",
        item_list_name: campaign?.titles?.[0] || "Product Detail",
        items: [item],
      },
    });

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
  customerId,
}: {
  orderData: any;
  product: any;
  variant: any;
  totalPrice: number;
  deliveryFee: number;
  coupon?: any;
  transactionId: string;
  customerId?: string;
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
      id: variant?.SKU || product.SKU || product._id,
      item_id: variant?.SKU || product.SKU || product._id,
      item_name: product.title,
      currency: "BDT",
      price: unitPrice,
      item_category:
        typeof product.category_id === "object"
          ? product.category_id?.title
          : undefined,
      item_brand:
        typeof product.brand_id === "object"
          ? product.brand_id?.title
          : undefined,
      item_variant:
        variant?.attributes
          ?.map((attr: any) => attr.attribute_item_id?.item_name)
          .join(", ") || undefined,
      quantity: quantity,
    };

    // Calculate total value (sum of price * quantity for all items, excluding shipping)
    const value = unitPrice * quantity;

    // Calculate tax (if applicable, set to 0 for now)
    const tax = 0;

    // Hash email and phone for privacy (SHA-256)
    const hashString = async (str: string) => {
      const msgBuffer = new TextEncoder().encode(str);
      const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
    };

    // Create customer object
    const customer = {
      id: customerId || undefined,
      first_name: orderData.userName?.split(" ")[0] || "",
      last_name: orderData.userName?.split(" ").slice(1).join(" ") || "",
      billing_first_name: orderData.userName?.split(" ")[0] || "",
      billing_last_name:
        orderData.userName?.split(" ").slice(1).join(" ") || "",
      billing_address_1: orderData.address || "",
      billing_city: orderData.district || "",
      billing_state: orderData.thana || "",
      billing_country: "BD",
      billing_phone: orderData.phoneNumber || "",
      shipping_first_name: orderData.userName?.split(" ")[0] || "",
      shipping_last_name:
        orderData.userName?.split(" ").slice(1).join(" ") || "",
      shipping_address_1: orderData.address || "",
      shipping_city: orderData.district || "",
      shipping_state: orderData.thana || "",
      shipping_country: "BD",
    };

    // Send event with ecommerce object structure
    sendGTMEvent({
      event: "purchase",
      pageType: "order-received",
      ecommerce: {
        transaction_id: transactionId,
        value: value,
        tax: tax,
        shipping: deliveryFee,
        currency: "BDT",
        coupon: coupon?.coupon_code || undefined,
        items: [item],
        customer: customer,
      },
      new_customer: orderData.customer_type === "new" || undefined,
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
 * Track a purchase event from the saved order document (fetched by the
 * success page). Unlike trackPurchase — which relies on a localStorage
 * hand-off from the single-product form — this works for every flow
 * that lands on /order/success: cart checkout, quick order, and
 * payment-gateway returns (SSLCommerz/bKash). Supports multi-item
 * orders.
 */
export const trackPurchaseFromOrder = (order: any) => {
  try {
    const items = (order.items || []).map((item: any) => {
      const variant = item.product_variant_id || {};
      const product = variant.product_id || {};
      return {
        id: variant.SKU || variant._id,
        item_id: variant.SKU || variant._id,
        item_name: product.title,
        currency: "BDT",
        price: item.unit_price,
        item_variant: item.variant_attribute_names?.join(", ") || undefined,
        quantity: item.quantity,
      };
    });

    sendGTMEvent({
      event: "purchase",
      pageType: "order-received",
      ecommerce: {
        transaction_id: order.reference_no || order.invoice_id || order._id,
        value: order.subtotal,
        tax: 0,
        shipping: order.delivery_charge,
        currency: "BDT",
        coupon: order.coupon_code || undefined,
        items,
        customer: order.name
          ? {
              first_name: order.name?.split(" ")[0] || "",
              last_name: order.name?.split(" ").slice(1).join(" ") || "",
              billing_phone: order.phone || "",
              billing_address_1: order.address || "",
              billing_city: order.district || "",
              billing_state: order.thana || "",
              billing_country: "BD",
            }
          : undefined,
      },
    });

    console.log("GTM Event - purchase:", {
      transaction_id: order.reference_no || order.invoice_id || order._id,
      value: order.subtotal,
      shipping: order.delivery_charge,
      items,
    });
  } catch (error) {
    console.error("Error tracking purchase from order:", error);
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

    const item = {
      id: variant?.SKU || product.SKU || product._id,
      item_id: variant?.SKU || product.SKU || product._id,
      item_name: product.title,
      currency: "BDT",
      price: unitPrice,
      item_category:
        typeof product.category_id === "object"
          ? product.category_id?.title
          : undefined,
      item_brand:
        typeof product.brand_id === "object"
          ? product.brand_id?.title
          : undefined,
      item_variant:
        variant?.attributes
          ?.map((attr: any) => attr.attribute_item_id?.item_name)
          .join(", ") || undefined,
      quantity: quantity,
    };

    sendGTMEvent({
      event: "begin_checkout",
      pageType: "product-detail",
      ecommerce: {
        currency: "BDT",
        value: totalPrice,
        items: [item],
      },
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
      id: variant?.SKU || product.SKU || product._id,
      item_id: variant?.SKU || product.SKU || product._id,
      item_name: product.title,
      currency: "BDT",
      price: unitPrice,
      quantity: quantity,
    };

    sendGTMEvent({
      event: "add_payment_info",
      pageType: "product-detail",
      ecommerce: {
        currency: "BDT",
        value: totalPrice,
        payment_type: paymentMethod,
        items: [item],
      },
    });

    console.log("GTM Event - add_payment_info:", {
      payment_type: paymentMethod,
    });
  } catch (error) {
    console.error("Error tracking payment info:", error);
  }
};
