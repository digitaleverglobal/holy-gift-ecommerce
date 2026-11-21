import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { StatusCodes } from "http-status-codes";
import { sslCommerzInit } from "@/lib/payment/sslcommerz";
import { formatPhoneNumber } from "@/features/admin/sms/utils/phoneNumberUtils";
import { z } from "zod";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductVariantModel as OrderVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { connectToDatabase } from "@/database/db";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { calculateFreeDeliveryQuote } from "@/lib/delivery/freeDelivery";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { clearIncompleteOrdersForPlacedOrder } from "@/lib/orders/incompleteOrderCleanup";
import { autoAssignNewOrder } from "@/features/admin/order-auto-assign/server/autoAssignOrder";
import { checkBlacklist } from "@/features/admin/ip-mobile-blocked/actions/checkBlackListed";
import { ICustomerDoc } from "@/features/admin/customer/types/customerType";
import { OrderLimiterSettingsModel } from "@/features/admin/order-limit/schema/orderLimitSchema";
import { generateInvoiceId } from "@/lib/orders/invoiceId";
import { CouponModel } from "@/features/admin/coupons/schema/coupon.schema";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { fetchFraudCheckSystem } from "@/lib/fraud-check/systemFraudCheck";
import { calculateOrderTotals } from "@/lib/orders/orderTotals";
import {
  createOrderAccessToken,
  ORDER_ACCESS_COOKIE,
} from "@/features/admin/order-confirmation/lib/orderConfirmation";
import {
  buildOrderSpinRewardSnapshot,
  consumeSpinReward,
  finalizeSpinReward,
  releaseSpinReward,
  resolveSpinRewardForOrder,
  type ResolvedSpinReward,
} from "@/features/admin/spin-and-win/lib/orderRewardApplication";
import { getSiteSettings } from "@/lib/site-settings/server";

// Contact shown to a customer whose order was blocked: this site's support
// phone and email from Site Configuration (each storefront has its own)
async function supportContact() {
  const { supportPhone, supportEmail } = await getSiteSettings();
  return { supportPhone, supportEmail };
}

// Helper function to fetch courier history and calculate success rate
// const fetchCourierHistory = async (
//   mobileNumber: string
// ): Promise<{
//   mobile_number: string;
//   total_parcels: number;
//   total_delivered: number;
//   total_cancel: number;
//   success_rate: number;
// }> => {
//   try {
//     await new Promise((resolve) => setTimeout(resolve, 15));

//     const response = await fetch(`https://ci.aisheba.com/api/${mobileNumber}`);

//     if (!response.ok) {
//       throw new Error(`API request failed with status ${response.status}`);
//     }

//     const details = await response.json();

//     const Summaries = details?.data?.Summaries || {};

//     // Safely extract values with fallbacks
//     const steadfast = Summaries.Steadfast || {};
//     const redx = Summaries.RedX || {};
//     const pathao = Summaries.Pathao || {};
//     const paperfly = Summaries.Paperfly || {};

//     // Calculate totals
//     const totalParcels =
//       (steadfast["Total Parcels"] || 0) +
//       (redx["Total Parcels"] || 0) +
//       (pathao["Total Delivery"] || 0) +
//       (paperfly["Total Parcels"] || 0);

//     const totalDelivered =
//       (steadfast["Delivered Parcels"] || 0) +
//       (redx["Delivered Parcels"] || 0) +
//       (pathao["Successful Delivery"] || 0) +
//       (paperfly["Delivered Parcels"] || 0);

//     const totalCancel =
//       (steadfast["Canceled Parcels"] || 0) +
//       (redx["Canceled Parcels"] || 0) +
//       (pathao["Canceled Delivery"] || 0) +
//       (paperfly["Canceled Parcels"] || 0);

//     // Calculate success rate
//     const successRate =
//       totalParcels > 0 ? (totalDelivered / totalParcels) * 100 : 0;

//     return {
//       mobile_number: mobileNumber,
//       total_parcels: totalParcels,
//       total_delivered: totalDelivered,
//       total_cancel: totalCancel,
//       success_rate: successRate,
//     };
//   } catch (error) {
//     console.error("Error fetching courier history:", error);

//     // Return fallback data in case of error - return 0 to trigger blocking if minimum_success_rate > 0
//     return {
//       mobile_number: mobileNumber,
//       total_parcels: 0,
//       total_delivered: 0,
//       total_cancel: 0,
//       success_rate: 0, // This will trigger blocking if minimum rate is set
//     };
//   }
// };

// Fetch courier history using the new internal fraud check system
// Uses system-level credentials to check all configured courier services
const fetchCourierHistory = async (
  mobileNumber: string,
): Promise<{
  mobile_number: string;
  total_parcels: number;
  total_delivered: number;
  total_cancel: number;
  success_rate: number;
}> => {
  try {
    const result = await fetchFraudCheckSystem(mobileNumber);

    return {
      mobile_number: result.mobile_number,
      total_parcels: result.total_parcels,
      total_delivered: result.total_delivered,
      total_cancel: result.total_cancel,
      success_rate:
        result.total_parcels > 0
          ? (result.total_delivered / result.total_parcels) * 100
          : 0,
    };
  } catch (error) {
    console.error("Error fetching courier history:", error);

    // Return fallback data in case of error - return 0 to trigger blocking if minimum_success_rate > 0
    return {
      mobile_number: mobileNumber,
      total_parcels: 0,
      total_delivered: 0,
      total_cancel: 0,
      success_rate: 0,
    };
  }
};

const orderValidationSchema = z.object({
  phone: z.string().min(11, "Phone number must be at least 11 digits"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  address: z.string().min(5, "Address must be at least 5 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  district: z.string().optional(),
  thana: z.string().optional(),
  items: z
    .array(
      z.object({
        product_variant_id: z.string(),
        quantity: z.number().min(1),
        unit_price: z.number().min(0),
        // Campaign gift line — the price is re-validated server-side
        is_gift: z.boolean().optional(),
      }),
    )
    .min(1, "At least one item is required"),
  order_source: z.string().nullable().optional(),
  order_tag: z.string().nullable().optional(),
  customer_tag: z.string().nullable().optional(),
  device_id: z.string().nullable().optional(),
  order_status: z
    .string()
    .refine(
      (val) =>
        ["pending", "processing", "confirmed", "hold", "cancelled"].includes(
          val,
        ),
      "Invalid order status",
    )
    .default("pending"),
  payment_method: z
    .string()
    .refine(
      (val) => ["cod", "bkash", "sslcommerz"].includes(val),
      "Invalid payment method",
    ),
  payment_status: z.enum(["unpaid", "partial", "paid", "refunded"]).optional(),
  subtotal: z.number().min(0),
  delivery_location: z.enum(["inside_dhaka", "outside_dhaka"]),
  // Coupon fields
  coupon_id: z.string().optional(),
  coupon_code: z.string().optional(),
  coupon_discount_type: z.enum(["percentage", "amount"]).optional(),
  coupon_discount_amount: z.number().min(0).optional(),
  coupon_amount: z.number().min(0).optional(),
  // Offer fields
  offer_discount_amount: z.number().min(0).optional(),
  // 🎁 Spin & Win — the code only. Every monetary value for this reward
  // is recomputed server-side; nothing the client sends about it is trusted.
  spin_reward_code: z.string().trim().max(32).optional(),
  // 🎁 Campaign checkout — used to resolve the gift product offer
  campaign_id: z.string().optional(),
  // 🎁 Product gifts — products whose configured gift should apply
  product_gift_source_ids: z.array(z.string()).max(20).optional(),
  // Free delivery flag (from free_delivery offer type)
  free_delivery: z.boolean().optional(),
  // Facebook Ad Tracking fields
  facebook_tracking: z
    .object({
      ad_account_id: z.string().optional(),
      campaign_id: z.string().optional(),
      adset_id: z.string().optional(),
      ad_id: z.string().optional(),
      click_id: z.string().optional(),
      captured_at: z.union([z.string(), z.date()]).optional(),
    })
    .optional()
    .nullable(),
  // Bump order fields
  is_bump_order: z.boolean().optional(),
  parent_order_id: z.string().optional(),
});

export type IOrderType = z.infer<typeof orderValidationSchema>;

function hoursAgo(n: number) {
  const d = new Date();
  d.setHours(d.getHours() - n);
  return d;
}
async function evaluateBlockStatus(
  customer: ICustomerDoc,
  options: {
    device_id?: string;
    ip_address?: string;
    phone_number?: string;
  },
): Promise<boolean> {
  console.log(
    "🔍 evaluateBlockStatus FUNCTION CALLED for customer:",
    customer.phone,
  );

  const { device_id, ip_address, phone_number } = options;
  const settings = await OrderLimiterSettingsModel.findOne();

  if (!settings || !settings.enable_order_limiter) {
    console.log("🔍 Order limiter disabled or no settings found");
    return false;
  }

  // 🟢 Skip if customer is whitelisted or permanently blocked
  if (customer.block_info?.status === "whitelisted") {
    console.log(
      `✅ Customer ${customer.phone} is whitelisted, skipping block check.`,
    );
    return false;
  }

  if (customer.block_info?.status === "permanent") {
    console.log(`🚫 Customer ${customer.phone} is permanently blocked`);
    return true;
  }

  // Check if customer is still in unblock period
  if (
    customer.block_info?.unblock_at &&
    new Date() < customer.block_info.unblock_at
  ) {
    console.log(
      `🚫 Customer ${
        customer.phone
      } is still in unblock period until: ${customer.block_info.unblock_at.toISOString()}`,
    );
    return true;
  }

  // Clear expired unblock period
  // if (customer.block_info?.unblock_at && new Date() >= customer.block_info.unblock_at) {
  //   console.log(`✅ Customer ${customer.phone} unblock period expired, resetting`);
  //   customer.block_info.unblock_at = null;
  //   if (customer.block_info.status === 'auto_blocked') {
  //     customer.block_info.status = 'none';
  //     customer.status = 'active';
  //   }
  //   await customer.save();
  // }

  const timeLimit = settings.time_limit_minutes * 60 * 1000;

  // 🆕 Determine the "since" date - use unblock_at if it's more recent than (now - timeLimit)
  let since: Date;
  const timeBasedSince = new Date(Date.now() - timeLimit);
  const currentTime = new Date();
  if (customer.block_info?.unblock_at) {
    // Use unblock_at if it's more recent than the time-based window
    if (customer.block_info.unblock_at > timeBasedSince) {
      since = customer.block_info.unblock_at;
      console.log(
        `🔍 Using unblock_at as since date (more recent): ${since.toISOString()}`,
      );
    } else {
      since = timeBasedSince;
      console.log(
        `🔍 Using time-based since (unblock_at is older): ${since.toISOString()}`,
      );
    }
  } else {
    // No unblock_at set, use normal time-based checking
    since = timeBasedSince;
    console.log(
      `🔍 No unblock_at, using time-based since: ${since.toISOString()}`,
    );
  }

  console.log(`🔍 Current time: ${currentTime.toISOString()}`);
  console.log(`🔍 Time window: ${settings.time_limit_minutes} minutes`);
  console.log(`🔍 Time-based since would be: ${timeBasedSince.toISOString()}`);
  console.log(`🔍 Final since date: ${since.toISOString()}`);

  let totalRecentOrders = 0;

  // Check by IP address
  if (settings.check_by_ip_address && ip_address) {
    const ipOrders = await OrderModel.countDocuments({
      user_ip: ip_address,
      createdAt: { $gte: since },
    });
    console.log(
      `🔍 Orders from IP ${ip_address} since ${since.toISOString()}: ${ipOrders}`,
    );
    totalRecentOrders = Math.max(totalRecentOrders, ipOrders);
  }

  // Check by device_id
  if (settings.check_by_device_id && device_id) {
    const deviceOrders = await OrderModel.countDocuments({
      device_id: device_id,
      createdAt: { $gte: since },
    });
    const orderCreateAt = await OrderModel.find({
      device_id: device_id,
      createdAt: { $gte: since },
    }).select("createdAt");

    // Format the order dates for better readability
    const formattedOrderDates = orderCreateAt.map((order) =>
      order?.createdAt?.toISOString(),
    );
    console.log(
      `🔍 Orders from device ${device_id} since ${since.toISOString()}: ${deviceOrders}`,
      formattedOrderDates,
    );
    totalRecentOrders = Math.max(totalRecentOrders, deviceOrders);
  }

  // Check by phone number (via customer reference)
  if (settings.check_by_phone_number && phone_number) {
    const customerByPhone = await CustomerModel.findOne({
      phone: phone_number,
    });
    if (customerByPhone) {
      const phoneOrders = await OrderModel.countDocuments({
        customer: customerByPhone._id,
        createdAt: { $gte: since },
      });
      console.log(
        `🔍 Orders from phone ${phone_number} since ${since.toISOString()}: ${phoneOrders}`,
      );
      totalRecentOrders = Math.max(totalRecentOrders, phoneOrders);
    }
  }

  console.log(
    `🔍 Total recent orders since ${since.toISOString()}: ${totalRecentOrders}, Maximum allowed: ${
      settings.maximum_orders
    }`,
  );

  if (totalRecentOrders >= settings.maximum_orders) {
    const unblockAt = new Date(
      Date.now() + settings.time_limit_minutes * 60 * 1000,
    );
    console.log(
      `🚫 Customer exceeded order limit. Blocking until: ${unblockAt.toISOString()}`,
    );

    customer.block_info = {
      status: "auto_blocked",
      reason: `Exceeded ${settings.maximum_orders} order(s) within ${settings.time_limit_minutes} minute(s)`,
      ip_address,
      device_id,
      phone_number,
      blocked_at: new Date(),
      unblock_at: unblockAt,
    };
    customer.status = "blocked";
    await customer.save();
    return true;
  }

  console.log("✅ Customer within order limits");
  return false;
}
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    // 🔍 Debug: Clone the request to read the body without consuming it
    const requestClone = request.clone();
    const rawBody = await requestClone.json();
    console.log("🔍 Raw request body keys:", Object.keys(rawBody));
    console.log(
      "🔍 Raw facebook_tracking in request:",
      rawBody.facebook_tracking,
    );
    console.log("🔍 Full body:", JSON.stringify(rawBody, null, 2));

    const payload = await validateRequestBody(request, orderValidationSchema);

    // 🔍 Debug Facebook tracking data after validation
    console.log(
      "🔍 Facebook tracking data received after validation:",
      payload.facebook_tracking,
    );

    // Get client IP for blacklist checking
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      request.headers.get("cf-connecting-ip") ||
      undefined;

    // Normalize and validate Bangladeshi phone numbers
    const localMsisdn = payload.phone.replace(/^\+88/, "");
    if (!/^(01[3-9]\d{8})$/.test(localMsisdn)) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid Bangladeshi phone number.",
      );
    }
    const normalizedPhone = "+88" + localMsisdn;

    // Simple blacklist check - if blocked, return user-friendly message
    const blacklistResult = await checkBlacklist(clientIp, normalizedPhone);
    if (blacklistResult.success && blacklistResult.isBlocked) {
      return createSuccessResponse(
        {
          blocked: true,
          type: blacklistResult.blockedType,
          message:
            "Your account has been temporarily restricted. Please contact our customer support team for assistance.",
          ...(await supportContact()),
        },
        StatusCodes.FORBIDDEN,
        "Order blocked - Contact customer support",
      );
    }
    // Upsert customer by phone
    const customer = await CustomerModel.findOneAndUpdate(
      { phone: normalizedPhone },
      {
        $set: { name: payload.name, email: payload.email || undefined },
        $inc: { total_order: 1 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    // 🟢 Check if customer is manually or permanently blocked
    if (
      customer.block_info?.status === "manually_blocked" ||
      customer.block_info?.status === "permanent"
    ) {
      return createSuccessResponse(
        {
          blocked: true,
          type: customer.block_info.status,
          message:
            "Your account is blocked. Please contact support for assistance.",
          ...(await supportContact()),
        },
        StatusCodes.FORBIDDEN,
        "Order blocked - Permanent or manual block",
      );
    }

    // 🟢 Step 2: Skip block check for whitelisted customers
    if (customer.block_info?.status === "whitelisted") {
      console.log(
        `✅ Customer ${customer.phone} is whitelisted, skipping block check.`,
      );
    } else {
      // 🟠 Step 3: Run dynamic block evaluation (using evaluateBlockStatus)
      const wasBlocked = await evaluateBlockStatus(customer, {
        device_id: payload.device_id as string, // optional, pass from frontend if available
        ip_address: clientIp,
        phone_number: normalizedPhone,
      });

      if (wasBlocked) {
        return createSuccessResponse(
          {
            blocked: true,
            type: "auto_blocked",
            message:
              "Your account has been temporarily restricted due to frequent orders. Please try again later or contact support.",
            ...(await supportContact()),
          },
          StatusCodes.FORBIDDEN,
          "Order blocked - Auto rule triggered",
        );
      }
    }

    // 🟢 Step 4: Check success rate blocking (skip for whitelisted customers)
    if (customer.block_info?.status !== "whitelisted") {
      const settings = await OrderLimiterSettingsModel.findOne();

      if (settings?.enable_success_rate_blocking) {
        console.log(
          `🔍 Checking success rate for customer: ${normalizedPhone}`,
        );
        console.log(settings.minimum_success_rate);
        try {
          const courierHistory = await fetchCourierHistory(normalizedPhone);
          const customerSuccessRate = courierHistory.success_rate;
          const minimumRequired = settings.minimum_success_rate || 50;

          console.log(
            `📊 Customer success rate: ${customerSuccessRate.toFixed(
              2,
            )}%, Minimum required: ${minimumRequired}%`,
          );
          console.log(
            `📊 Total parcels: ${courierHistory.total_parcels}, Delivered: ${courierHistory.total_delivered}`,
          );

          // Block if success rate is below minimum AND customer has order history
          // OR if success rate is 0 and minimum is greater than 0 (to catch failed API calls)
          if (
            (customerSuccessRate < minimumRequired &&
              courierHistory.total_parcels > 0) ||
            (customerSuccessRate === 0 &&
              minimumRequired > 0 &&
              courierHistory.total_parcels === 0)
          ) {
            console.log(
              `🚫 Customer blocked due to low success rate: ${customerSuccessRate.toFixed(
                2,
              )}% < ${minimumRequired}%`,
            );

            return createSuccessResponse(
              {
                blocked: true,
                type: "success_rate_blocked",
                message:
                  settings.success_rate_failure_message ||
                  "Your order cannot be processed due to security concerns. Please contact customer support.",
                success_rate: customerSuccessRate,
                minimum_required: minimumRequired,
              },
              StatusCodes.FORBIDDEN,
              "Order blocked - Low success rate",
            );
          }

          console.log(
            `✅ Customer success rate check passed: ${customerSuccessRate.toFixed(
              2,
            )}% >= ${minimumRequired}%`,
          );
        } catch (error) {
          console.error("Error checking success rate:", error);
          // Continue with order creation if success rate check fails
          // This ensures we don't block legitimate customers due to API issues
        }
      }
    }

    // Resolve payment gateway by type
    const gateway = await PaymentGatewayModel.findOne({
      type: payload.payment_method,
      status: "active",
    }).lean();
    if (!gateway) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Selected payment method is unavailable.",
      );
    }

    // ═══════════════════════════════════════════════════════════════
    // 🎁 Campaign gift product — priced and enforced server-side
    // ═══════════════════════════════════════════════════════════════
    // When ordering from a campaign with a gift product, the gift is
    // included at the campaign's configured price no matter which
    // campaign product the customer picked. Nothing monetary the client
    // sends about the gift is trusted.
    const giftOverrides: Array<{ variant_ids: string[]; price: number }> = [];
    if (payload.campaign_id) {
      const campaign = await CampaignModel.findById(payload.campaign_id)
        .select("gift_product status ending_date")
        .lean();
      const gift = campaign ? (campaign as any).gift_product : null;
      const campaignIsActive =
        campaign &&
        (campaign as any).status === "active" &&
        (!(campaign as any).ending_date ||
          new Date((campaign as any).ending_date) >= new Date());

      // The giftable variants of the gift product — the customer picks one
      const giftVariantIds: string[] = Array.isArray(gift?.variant_ids)
        ? gift.variant_ids.map((id: any) => String(id))
        : gift?.variant_id
          ? [String(gift.variant_id)]
          : [];

      if (gift && giftVariantIds.length > 0 && campaignIsActive) {
        const giftPrice = Number(gift.price) || 0;
        // Buy X get Y — X campaign-product units unlock Y gift units
        const required = Math.max(1, Number(gift.required_quantity) || 1);
        const giftQtyPerRule = Math.max(1, Number(gift.gift_quantity) || 1);
        let hasGiftLine = false;

        // Normalize any gift line the client sent to the server price
        for (const item of payload.items) {
          if (item.is_gift) {
            if (!giftVariantIds.includes(String(item.product_variant_id))) {
              return createSuccessResponse(
                null,
                StatusCodes.BAD_REQUEST,
                "Gift product does not match the campaign offer",
              );
            }
            item.unit_price = giftPrice;
            hasGiftLine = true;
          }
        }

        // Campaign product units bought (gift lines excluded)
        const mainQty = payload.items
          .filter(
            (item) =>
              !item.is_gift &&
              !giftVariantIds.includes(String(item.product_variant_id)),
          )
          .reduce((sum, item) => sum + item.quantity, 0);
        const eligibleUnits = Math.floor(mainQty / required) * giftQtyPerRule;

        if (eligibleUnits > 0) {
          for (const item of payload.items) {
            if (item.is_gift) {
              item.quantity = eligibleUnits;
            }
          }
          if (!hasGiftLine) {
            // Append with the first giftable variant — unless the customer
            // is already buying the gift product itself as their main item
            const buysGiftVariant = payload.items.some((item) =>
              giftVariantIds.includes(String(item.product_variant_id)),
            );
            if (!buysGiftVariant) {
              payload.items.push({
                product_variant_id: giftVariantIds[0],
                quantity: eligibleUnits,
                unit_price: giftPrice,
                is_gift: true,
              });
              hasGiftLine = true;
            }
          }
        } else {
          // Condition not met — drop any client-sent gift lines so an
          // ineligible gift is never charged or fulfilled
          payload.items = payload.items.filter(
            (item) =>
              !(
                item.is_gift &&
                giftVariantIds.includes(String(item.product_variant_id))
              ),
          );
          hasGiftLine = false;
        }

        // Only price the dedicated gift line at the gift price — never
        // the customer's own main item, even if it happens to be the
        // same variant.
        if (hasGiftLine) {
          giftOverrides.push({
            variant_ids: giftVariantIds,
            price: giftPrice,
          });
        }
      }
    }

    // ═══════════════════════════════════════════════════════════════
    // 🎁 Product-level gifts — configured on the product in admin
    // ═══════════════════════════════════════════════════════════════
    // Applies wherever the product is bought (product pages + cart
    // checkout): the client says which source products the order is for;
    // eligibility, quantity and price are recomputed here from the DB.
    // Product gifts never combine with campaign checkout — a campaign
    // order gets only the campaign's own gift.
    if (payload.product_gift_source_ids?.length && !payload.campaign_id) {
      const sourceIds = [
        ...new Set(payload.product_gift_source_ids),
      ].slice(0, 20);
      const allVariantIds = payload.items.map(
        (item) => item.product_variant_id,
      );
      const variants = await OrderVariantModel.find({
        _id: { $in: allVariantIds },
      })
        .select("product_id")
        .lean();
      const variantToProduct = new Map(
        variants.map((variant) => [
          String(variant._id),
          String(variant.product_id),
        ]),
      );
      const sourceProducts = (await ProductModel.find({
        _id: { $in: sourceIds },
      })
        .select("gift_product")
        .lean()) as any[];

      for (const product of sourceProducts) {
        const gift = product.gift_product;
        const giftVariantIds: string[] = Array.isArray(gift?.variant_ids)
          ? gift.variant_ids.map((id: any) => String(id))
          : [];
        if (!gift || giftVariantIds.length === 0) continue;

        // How many units of THIS product were bought (gift lines excluded)
        const mainQty = payload.items
          .filter(
            (item) =>
              !item.is_gift &&
              variantToProduct.get(String(item.product_variant_id)) ===
                String(product._id),
          )
          .reduce((sum, item) => sum + item.quantity, 0);
        const required = Math.max(1, Number(gift.required_quantity) || 1);
        const giftQty = Math.max(1, Number(gift.gift_quantity) || 1);
        const eligible = Math.floor(mainQty / required) * giftQty;
        if (eligible <= 0) {
          // Condition not met — drop any client-sent gift lines for this
          // gift so an ineligible gift is never charged or fulfilled
          payload.items = payload.items.filter(
            (item) =>
              !(
                item.is_gift &&
                giftVariantIds.includes(String(item.product_variant_id))
              ),
          );
          continue;
        }

        const giftPrice = Number(gift.price) || 0;
        let hasGiftLine = false;
        for (const item of payload.items) {
          if (
            item.is_gift &&
            giftVariantIds.includes(String(item.product_variant_id))
          ) {
            item.unit_price = giftPrice;
            item.quantity = eligible;
            hasGiftLine = true;
          }
        }

        if (!hasGiftLine) {
          // Don't double-gift when the gift product itself is a main item
          const buysGiftVariant = payload.items.some(
            (item) =>
              !item.is_gift &&
              giftVariantIds.includes(String(item.product_variant_id)),
          );
          if (buysGiftVariant) continue;
          payload.items.push({
            product_variant_id: giftVariantIds[0],
            quantity: eligible,
            unit_price: giftPrice,
            is_gift: true,
          });
        }

        giftOverrides.push({ variant_ids: giftVariantIds, price: giftPrice });
      }
    }

    // The new permanent product/cart rules are evaluated from database data.
    // payload.free_delivery remains only for the separate earned customer gift.
    const deliveryQuote = await calculateFreeDeliveryQuote(
      payload.items.map((item) => ({
        product_variant_id: item.product_variant_id,
        quantity: item.quantity,
      })),
      payload.delivery_location,
      // The free-delivery threshold is re-decided below against the
      // server's own discounted subtotal. Passing the client's number
      // here would let a raw (undiscounted) subtotal win free delivery.
      undefined,
      giftOverrides.length > 0 ? giftOverrides : undefined,
    );
    const computedSubtotal = deliveryQuote.merchandise_subtotal;

    // ═══════════════════════════════════════════════════════════════
    // 💸 Coupon — validated *and priced* from the coupon document
    // ═══════════════════════════════════════════════════════════════
    // The client sends the code; the discount is computed here. Nothing
    // the browser sends about the amount is trusted.
    let couponData: {
      coupon_id: unknown;
      coupon_code: string;
      coupon_discount_type: string;
      coupon_discount_amount: number;
      coupon_amount: number;
    } | null = null;
    let couponDiscount = 0;

    if (payload.coupon_code && payload.coupon_id) {
      try {
        const coupon = await CouponModel.findById(payload.coupon_id);
        if (!coupon) {
          return createSuccessResponse(
            null,
            StatusCodes.BAD_REQUEST,
            "Coupon not found",
          );
        }
        if (
          coupon.coupon_code.toUpperCase() !== payload.coupon_code.toUpperCase()
        ) {
          return createSuccessResponse(
            null,
            StatusCodes.BAD_REQUEST,
            "Coupon code does not match",
          );
        }
        if (coupon.status !== "active") {
          return createSuccessResponse(
            null,
            StatusCodes.BAD_REQUEST,
            "Coupon is no longer active",
          );
        }
        if (coupon.expiry_date < new Date()) {
          return createSuccessResponse(
            null,
            StatusCodes.BAD_REQUEST,
            "Coupon has expired",
          );
        }
        if (coupon.used_count >= coupon.maximum_use) {
          return createSuccessResponse(
            null,
            StatusCodes.BAD_REQUEST,
            "Coupon usage limit exceeded",
          );
        }

        // Measured against the merchandise total, before any discount —
        // otherwise a second discount could drag the order under the bar
        // the coupon was already judged against.
        const minimumPurchase = (coupon as any).minimum_purchase || 0;
        if (minimumPurchase > 0 && computedSubtotal < minimumPurchase) {
          return createSuccessResponse(
            null,
            StatusCodes.BAD_REQUEST,
            `This coupon requires a minimum purchase of ৳${minimumPurchase}. Your current subtotal is ৳${computedSubtotal.toFixed(2)}.`,
          );
        }

        const configuredAmount = Number(coupon.coupon_amount || 0);
        const rawDiscount =
          coupon.discount_type === "percentage"
            ? (computedSubtotal * configuredAmount) / 100
            : configuredAmount;
        // Never discount more than the goods are worth.
        couponDiscount = Math.min(
          Math.max(0, Math.round(rawDiscount * 100) / 100),
          computedSubtotal,
        );

        couponData = {
          coupon_id: coupon._id,
          coupon_code: coupon.coupon_code,
          coupon_discount_type: coupon.discount_type,
          coupon_discount_amount: couponDiscount,
          coupon_amount: configuredAmount,
        };
      } catch (error: any) {
        console.error("❌ Coupon validation error:", error);
        return createSuccessResponse(
          null,
          StatusCodes.BAD_REQUEST,
          "Failed to validate coupon",
        );
      }
    }

    // Customer offer discount. Still client-supplied, but clamped so it
    // can never take the order below zero alongside the coupon.
    const offerDiscount = Math.min(
      Math.max(0, Number(payload.offer_discount_amount || 0)),
      Math.max(0, computedSubtotal - couponDiscount),
    );

    // ═══════════════════════════════════════════════════════════════
    // 🎁 Spin & Win — re-validated and re-priced from the database
    // ═══════════════════════════════════════════════════════════════
    // The client sends only `spin_reward_code`. The reward's existence,
    // ownership (phone match), status, expiry, minimum-order condition
    // and monetary value are all resolved here from DB prices, so a
    // tampered request cannot inflate the discount or claim a reward
    // belonging to someone else.
    let resolvedSpinReward: ResolvedSpinReward | null = null;
    try {
      resolvedSpinReward = await resolveSpinRewardForOrder({
        phone: normalizedPhone,
        rewardCode: payload.spin_reward_code,
        items: payload.items.map((item) => ({
          product_variant_id: item.product_variant_id,
          quantity: item.quantity,
        })),
      });
    } catch (spinError) {
      // A reward problem must never block a legitimate order.
      console.error("Spin & Win reward resolution failed:", spinError);
      resolvedSpinReward = null;
    }

    const spinDiscount = resolvedSpinReward?.evaluation.discount_amount || 0;
    const spinFreeDelivery =
      resolvedSpinReward?.evaluation.free_delivery || false;

    // ═══════════════════════════════════════════════════════════════
    // 🧮 Totals — every figure derived here, none taken from the client
    // ═══════════════════════════════════════════════════════════════
    // `payload.subtotal` is deliberately ignored for pricing. The four
    // order entry points disagreed about whether it already had the
    // coupon taken off, so product-page orders silently lost the coupon
    // while cart orders kept it. Deriving it here makes every path agree
    // and removes a way to under-pay by editing the request.
    // Free delivery earned by cart total is judged on the coupon/offer
    // discounted subtotal, matching the /api/checkout/quote preview. The
    // spin reward is excluded so a reward can't also unlock free
    // shipping as a side effect — it has its own free_delivery flag.
    const subtotalForThreshold = Math.max(
      0,
      computedSubtotal - couponDiscount - offerDiscount,
    );
    const freeByThreshold =
      deliveryQuote.threshold_enabled &&
      deliveryQuote.threshold_amount > 0 &&
      subtotalForThreshold >= deliveryQuote.threshold_amount;
    const earnsFreeDelivery =
      Boolean(payload.free_delivery) ||
      deliveryQuote.free_delivery_reason === "product" ||
      freeByThreshold;

    const pricing = calculateOrderTotals({
      merchandiseSubtotal: computedSubtotal,
      couponDiscount,
      offerDiscount,
      spinDiscount,
      baseDeliveryCharge: deliveryQuote.base_delivery_charge,
      freeDelivery: earnsFreeDelivery || spinFreeDelivery,
      advancePayment: 0,
    });
    const discountedSubtotal = pricing.discountedSubtotal;
    const shipping_charge = pricing.shippingCharge;
    const subtotal = pricing.subtotal;
    const grand_total = pricing.grandTotal;

    /**
     * 💰 Payment Calculation Logic - Multi-Product Cart Support
     *
     * For multiple products with different payment configurations:
     * 1. Analyze ALL products in cart to determine payment requirements
     * 2. If ANY product has "full-payment" or "partial-payment" → ignore gateway config
     * 3. Calculate advance payment:
     *    - Full-payment products: Sum of (price × quantity)
     *    - Partial-payment products: Sum of (partial_payment_amount × quantity)
     *    - Add delivery charge to advance payment
     * 4. Due amount: No-payment products + any remaining amounts
     * 5. If ALL products are "no-payment" → use gateway configuration
     */

    // Fetch payment configuration for ALL products in cart
    const { ProductVariantModel } = await import("@/database/models");
    const productPaymentConfigs: Array<{
      payment_option: string;
      partial_payment_amount: number;
      item_total: number;
      quantity: number;
    }> = [];

    let hasFullPayment = false;
    let hasPartialPayment = false;

    for (const item of payload.items) {
      try {
        const variant = (await ProductVariantModel.findOne({
          _id: item.product_variant_id,
        }).lean()) as any;

        if (variant) {
          const product = (await ProductModel.findOne({
            _id: variant.product_id,
          }).lean()) as any;

          if (product) {
            const itemTotal = item.quantity * item.unit_price;
            const paymentOption = product.payment_option || "no-payment";

            productPaymentConfigs.push({
              payment_option: paymentOption,
              partial_payment_amount: product.partial_payment_amount || 0,
              item_total: itemTotal,
              quantity: item.quantity,
            });

            if (paymentOption === "full-payment") hasFullPayment = true;
            if (paymentOption === "partial-payment") hasPartialPayment = true;
          }
        }
      } catch (error) {
        console.error("Error fetching product payment configuration:", error);
      }
    }

    let advance_payment = 0;

    // Check if any product requires payment (full or partial)
    const requiresPayment = hasFullPayment || hasPartialPayment;

    if (requiresPayment) {
      // Ignore gateway configuration - calculate based on product configs
      let fullPaymentTotal = 0;
      let partialPaymentTotal = 0;

      for (const config of productPaymentConfigs) {
        if (config.payment_option === "full-payment") {
          // Add full item total for full-payment products
          fullPaymentTotal += config.item_total;
        } else if (config.payment_option === "partial-payment") {
          // Add partial amount × quantity for partial-payment products
          partialPaymentTotal +=
            config.partial_payment_amount * config.quantity;
        }
        // no-payment products contribute to due amount (not advance)
      }

      // Advance payment = full payment products + partial amounts
      // If full-payment exists, include delivery charge in Pay Now
      // Otherwise delivery charge goes to Due amount
      advance_payment = fullPaymentTotal + partialPaymentTotal;
      if (hasFullPayment) {
        advance_payment += shipping_charge;
      }

      // Ensure advance payment doesn't exceed grand total
      advance_payment = Math.min(advance_payment, grand_total);
    } else {
      // All products are "no-payment" - use gateway configuration
      if (gateway.type === "cod") {
        advance_payment = 0;
      } else {
        const opt = gateway.charge_option as
          | "full_payment"
          | "delivery_charge_only"
          | "percentage"
          | "fixed_amount"
          | undefined;
        if (!opt || opt === "full_payment") {
          advance_payment = grand_total;
        } else if (opt === "delivery_charge_only") {
          advance_payment = shipping_charge;
        } else if (opt === "percentage") {
          const p = Math.max(
            0,
            Math.min(100, Number(gateway.percentage_value || 0)),
          );
          // Calculate percentage on product subtotal only, then add delivery
          const productSubtotal = Math.max(0, grand_total - shipping_charge);
          advance_payment =
            Math.round((productSubtotal * p) / 100) + shipping_charge;
        } else if (opt === "fixed_amount") {
          // Apply fixed amount to product subtotal only, then add delivery
          const productSubtotal = Math.max(0, grand_total - shipping_charge);
          advance_payment =
            Math.min(
              productSubtotal,
              Math.max(0, Number(gateway.fixed_amount || 0)),
            ) + shipping_charge;
        }
      }
    }

    // Capture client IP
    // const clientIp =
    //   request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    //   request.headers.get("x-real-ip") ||
    //   undefined;
    const orderSource = await OrderSourceModel.findOne({
      is_default: true,
    });

    let isDuplicate = false;

    // Duplicate rule: same customer, pending order within 12 hours
    if (customer) {
      const pendingRecent = await OrderModel.exists({
        customer: customer._id,
        createdAt: { $gte: hoursAgo(24) },
      });
      if (pendingRecent) {
        isDuplicate = true;
      }
    }

    // Due amount is derived from the post-reward total further down
    // (finalDueAmount), once the reward reservation has been confirmed.

    // Generate invoice ID
    const invoiceId = await generateInvoiceId();

    // 🎁 Reserve the Spin & Win reward before the order exists.
    // The atomic available→used flip means two orders racing on the same
    // reward cannot both succeed. If order creation then fails, the
    // catch block below releases it again.
    if (resolvedSpinReward) {
      const consumed = await consumeSpinReward(resolvedSpinReward.reward._id);
      if (!consumed) {
        // Someone else just used it — continue without the discount
        // rather than failing the order.
        console.warn(
          `Spin reward ${resolvedSpinReward.reward.reward_code} was already consumed; order proceeds without it.`,
        );
        resolvedSpinReward = null;
      }
    }

    // Priced again from the same inputs, because the reservation above
    // may have dropped the reward — including the free delivery it was
    // granting. `resolvedSpinReward` is null by now in that case.
    const finalSpinDiscount =
      resolvedSpinReward?.evaluation.discount_amount || 0;
    const finalTotals = calculateOrderTotals({
      merchandiseSubtotal: computedSubtotal,
      couponDiscount,
      offerDiscount,
      spinDiscount: finalSpinDiscount,
      baseDeliveryCharge: deliveryQuote.base_delivery_charge,
      freeDelivery:
        earnsFreeDelivery ||
        Boolean(resolvedSpinReward?.evaluation.free_delivery),
      advancePayment: advance_payment,
    });
    const finalSubtotal = finalTotals.subtotal;
    const finalGrandTotal = finalTotals.grandTotal;
    const finalAdvancePayment = finalTotals.advancePayment;
    // Nothing has been paid yet when the order is created. `advance_payment`
    // is only the amount the customer is *asked* to pay online; due_amount is
    // lowered by the bKash/SSLCommerz success callbacks once money actually
    // arrives. Storing grand_total - advance here left every failed or
    // abandoned online checkout with paid = 0 AND due = 0, and those orders
    // were later sent to the courier with COD 0.
    const finalDueAmount = finalGrandTotal;

    let order;
    try {
      order = await OrderModel.create({
        customer: customer._id,
        shipping_address: payload.address,
        district: payload.district || "",
        thana: payload.thana || "",
        delivery_location: payload.delivery_location,
        user_ip: clientIp,
        invoice_id: invoiceId,
        order_type: "online",
        device_id: payload.device_id,
        order_source: orderSource?._id,
        order_tag: payload.order_tag,
        customer_tag: payload.customer_tag,

        is_duplicate: isDuplicate,
        // Storefront orders always start pending. Status changes are server-authorized flows.
        order_status: "pending",
        payment_method: gateway._id,
        payment_status: payload.payment_status || "unpaid",

        shipping_charge,
        subtotal: finalSubtotal,
        discount_type: "none",
        discount_amount: 0,
        grand_total: finalGrandTotal,
        advance_payment: finalAdvancePayment,
        paid_amount: 0,
        due_amount: finalDueAmount,

        // Store original subtotal before discounts (for displaying price breakdown)
        original_subtotal: computedSubtotal,
        // Offer discount from offer_products (customer offers)
        offer_discount_amount: payload.offer_discount_amount || 0,

        // Coupon fields
        coupon_id: couponData?.coupon_id,
        coupon_code: couponData?.coupon_code,
        coupon_discount_type: couponData?.coupon_discount_type,
        coupon_discount_amount: couponData?.coupon_discount_amount,
        coupon_amount: couponData?.coupon_amount,

        // 🎁 Spin & Win reward snapshot (server-computed values only)
        has_spin_reward: Boolean(resolvedSpinReward),
        spin_reward: resolvedSpinReward
          ? buildOrderSpinRewardSnapshot(resolvedSpinReward, computedSubtotal)
          : undefined,

        // Facebook Ad Tracking
        facebook_tracking: payload.facebook_tracking || undefined,

        // Bump order fields
        is_bump_order: payload.is_bump_order || false,
        parent_order_id: payload.parent_order_id || null,
      });
    } catch (orderCreationError) {
      // Give the reward back — it was reserved for an order that never existed.
      if (resolvedSpinReward) {
        await releaseSpinReward(resolvedSpinReward.reward._id);
      }
      throw orderCreationError;
    }

    // 🎁 Link the reward to the order that consumed it (audit trail).
    if (resolvedSpinReward) {
      await finalizeSpinReward({
        rewardId: resolvedSpinReward.reward._id,
        orderId: order._id,
        orderInvoiceId: invoiceId,
        discountAmount: finalSpinDiscount,
      }).catch((error) =>
        console.error("Failed to link spin reward to order:", error),
      );
    }

    // 👤 Round-robin the new order to an employee enabled for auto-assign.
    await autoAssignNewOrder(order._id).catch((error) =>
      console.error("Failed to auto-assign order:", error),
    );

    // Create order items
    // 🎁 The variant the free-product reward applies to is marked so the
    // admin can tell a ৳0 line came from Spin & Win, not a manual edit.
    const freeProductVariantId =
      resolvedSpinReward?.evaluation.reward_type === "free_product"
        ? resolvedSpinReward.evaluation.applies_to_variant_id
        : undefined;
    const freeProductDiscount =
      resolvedSpinReward?.evaluation.discount_amount || 0;
    const freeProductQuantity = resolvedSpinReward?.evaluation.free_quantity || 0;

    const orderItems = await Promise.all(
      payload.items.map(async (item) => {
        const itemSubtotal = item.quantity * item.unit_price;
        const isRewardItem =
          Boolean(freeProductVariantId) &&
          item.product_variant_id === freeProductVariantId;

        return await OrderItemModel.create({
          order_id: order._id,
          product_variant_id: item.product_variant_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: itemSubtotal,
          discount_type: isRewardItem ? "amount" : "none",
          discount_amount: isRewardItem ? freeProductDiscount : 0,
          // Item total after the reward discount, never below zero.
          grand_total: isRewardItem
            ? Math.max(0, itemSubtotal - freeProductDiscount)
            : itemSubtotal,
          is_spin_reward_item: isRewardItem,
          spin_reward_discount: isRewardItem ? freeProductDiscount : 0,
          spin_reward_free_quantity: isRewardItem ? freeProductQuantity : 0,
          // 🎁 Campaign gift line — flags the special-price item in admin
          is_campaign_gift: item.is_gift === true,
        });
      }),
    );

    // 🟢 The checkout completed, so the incomplete-order leads captured while
    // the form was being filled are no longer abandoned - remove them.
    await clearIncompleteOrdersForPlacedOrder({
      phone: normalizedPhone,
      customerId: customer._id,
      variantIds: payload.items.map((i) => i.product_variant_id),
    }).catch((error) =>
      console.error("Failed to clear incomplete orders:", error),
    );

    // 🎯 Handle offer products - add offers to customer based on purchased products
    const offersToAdd: any[] = [];
    for (const item of payload.items) {
      try {
        // First, find the variant to get the product_id
        const { ProductVariantModel } = await import("@/database/models");
        const variant = (await ProductVariantModel.findOne({
          _id: item.product_variant_id,
        }).lean()) as any;

        if (!variant) {
          console.log(`⚠️ Variant not found: ${item.product_variant_id}`);
          continue;
        }

        // Now find the product with offer_products using the product_id from variant
        const product = (await ProductModel.findOne({
          _id: variant.product_id,
        }).lean()) as any;

        console.log(
          `🔍 Order API - Checking offers for variant: ${item.product_variant_id}`,
        );
        console.log(`🔍 Variant product_id: ${variant.product_id}`);
        console.log(
          `🔍 Product found: ${product ? product._id : null} (${product ? product.title : "N/A"})`,
        );
        console.log(`🔍 Product offer_products:`, product?.offer_products);

        // Check if offer_products exists AND has valid required fields
        // MongoDB subdocuments can exist as empty objects {}, so we need to validate actual content
        const offer = product?.offer_products;
        const hasValidOffer =
          offer &&
          offer.title &&
          offer.offer_type &&
          // For free_delivery, value is optional; for other types, value is required
          (offer.offer_type === "free_delivery" ||
            (offer.value !== undefined && offer.value !== null)) &&
          offer.products &&
          Array.isArray(offer.products) &&
          offer.products.length > 0;

        console.log(`🔍 Has valid offer: ${hasValidOffer}`);

        if (hasValidOffer) {
          const now = new Date();

          // Calculate expiration date if validity is set
          let expiresAt: Date | undefined;
          if (offer.validity && offer.validity > 0) {
            expiresAt = new Date(
              now.getTime() + offer.validity * 60 * 60 * 1000,
            );
          }

          offersToAdd.push({
            title: offer.title,
            description: offer.description,
            offer_type: offer.offer_type,
            value: offer.value,
            validity: offer.validity,
            products: offer.products,
            offer_image: offer.offer_image,
            expires_at: expiresAt,
            created_at: now,
            source_product_id: product._id,
          });

          console.log(
            `✅ Added offer "${offer.title}" for customer ${customer.phone}`,
          );
        } else {
          console.log(
            `ℹ️ No valid offer_products found for product: ${variant.product_id} (${product?.title || "Unknown"}). Offer data:`,
            {
              offer,
              hasTitle: !!offer?.title,
              hasType: !!offer?.offer_type,
              hasProducts: !!offer?.products?.length,
            },
          );
        }
      } catch (error) {
        console.error("Error processing offer for item:", error);
        // Continue processing other items even if one fails
      }
    }

    // Add all offers to customer
    if (offersToAdd.length > 0) {
      await CustomerModel.findByIdAndUpdate(customer._id, {
        $push: { offers: { $each: offersToAdd } },
      });
      console.log(`✅ Added ${offersToAdd.length} offer(s) to customer`);
    }

    // Fetch product details for the offers to return in response and store in order
    const offersResponse: any[] = [];
    if (offersToAdd.length > 0) {
      for (const offer of offersToAdd) {
        console.log(`🔍 Fetching products for offer: ${offer.title}`);
        console.log(`🔍 Offer products array:`, offer.products);

        const products = await ProductModel.find({
          _id: { $in: offer.products },
          status: "active",
        })
          .select("_id title slug images regular_price special_price")
          .lean();

        console.log(
          `🔍 Found ${products.length} products for offer (status: active)`,
        );

        const offerWithProducts = {
          title: offer.title,
          description: offer.description,
          offer_type: offer.offer_type,
          value: offer.value,
          validity: offer.validity,
          offer_image: offer.offer_image,
          expires_at: offer.expires_at,
          source_product_id: offer.source_product_id,
          products: products,
        };
        offersResponse.push(offerWithProducts);
      }

      console.log(
        `✅ Final offersResponse:`,
        JSON.stringify(offersResponse, null, 2),
      );

      // Store earned offers in the order for retrieval on success page
      await OrderModel.findByIdAndUpdate(order._id, {
        $set: { earned_offers: offersResponse },
      });
      console.log(`✅ Stored ${offersResponse.length} offer(s) in order`);
    }

    // 🎯 Increment coupon usage count if coupon was used
    if (couponData && couponData.coupon_id) {
      try {
        await CouponModel.findByIdAndUpdate(
          couponData.coupon_id,
          {
            $inc: { used_count: 1 },
          },
          { new: true },
        );
        console.log(
          `✅ Incremented usage count for coupon: ${couponData.coupon_code}`,
        );
      } catch (couponUpdateError) {
        console.error(
          "❌ Failed to increment coupon usage:",
          couponUpdateError,
        );
        // Don't fail the order creation, just log the error
      }
    }

    // Send order-created SMS to customer (best-effort, non-blocking)

    const formattedPhone = formatPhoneNumber(customer.phone || "");

    await sendSMS({
      templateKey: "order_created",
      phoneNumber: formattedPhone,
      variables: {
        customer_name: customer.name || "",
        invoice_id: order.invoice_id || order._id.toString(),
        total_amount: (order.grand_total || 0).toFixed(2).toString(),
      },
    });

    // Send IVR call to customer (best-effort, non-blocking)
    const { sendIVRCallAfterOrder } = await import(
      "@/features/admin/ivr/lib/ivrTrigger"
    );
    await sendIVRCallAfterOrder({
      orderId: order._id,
      customerId: customer._id,
      customerPhone: customer.phone || normalizedPhone,
      customerName: customer.name || "",
      invoiceId: order.invoice_id!,
      orderAmount: order.grand_total,
      orderStatus: order.order_status,
    });

    // If online payment with advance, initiate payment gateway
    if (gateway.type === "sslcommerz" && advance_payment > 0) {
      const result = await sslCommerzInit(
        {
          ...payload,
          product_variant_id: payload.items.map(
            (item) => item.product_variant_id,
          ),
          advance_payment: finalAdvancePayment,
          order_id: order._id.toString(),
          phone: normalizedPhone,
          // Must be the post-reward total, otherwise the gateway would
          // charge the customer the undiscounted amount.
          grand_total: finalGrandTotal,
        },
        gateway.store_id || "",
        gateway.store_password || "",
      );
      // }, env.SSLCOMMERZ_STORE_ID, env.SSLCOMMERZ_STORE_PASSWORD);

      if (result?.tran_id) {
        await OrderModel.updateOne(
          { _id: order._id },
          { $set: { transaction_id: result.tran_id } },
        );
      }
      const response = createSuccessResponse(result);
      response.cookies.set(
        ORDER_ACCESS_COOKIE,
        createOrderAccessToken(order._id.toString(), customer._id.toString()),
        {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          maxAge: 86400,
          path: "/",
        },
      );
      return response;
    }

    // If bKash payment with advance, initiate bKash payment
    if (gateway.type === "bkash" && advance_payment > 0) {
      try {
        const bkashResponse = await fetch(
          `${process.env.NEXT_PUBLIC_BASE_URL}/api/payment/bkash/create`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              amount: advance_payment,
              order_id: order._id.toString(),
              gateway: {
                username: gateway.username,
                password: gateway.password,
                app_key: gateway.app_key,
                app_secret: gateway.app_secret,
              },
            }),
          },
        );

        const bkashResult = await bkashResponse.json();

        if (bkashResult.success && bkashResult.data?.bkashURL) {
          // Update order with bKash payment details
          await OrderModel.updateOne(
            { _id: order._id },
            {
              $set: {
                transaction_id:
                  bkashResult.data.paymentID || `bkash-${Date.now()}`,
                payment_gateway_data: {
                  gateway: "bkash",
                  payment_id: bkashResult.data.paymentID,
                  redirect_url: bkashResult.data.bkashURL,
                },
              },
            },
          );

          const response = createSuccessResponse({
            order_id: order._id,
            bkashURL: bkashResult.data.bkashURL,
            paymentID: bkashResult.data.paymentID,
          });
          response.cookies.set(
            ORDER_ACCESS_COOKIE,
            createOrderAccessToken(
              order._id.toString(),
              customer._id.toString(),
            ),
            {
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
              maxAge: 86400,
              path: "/",
            },
          );
          return response;
        } else {
          throw new Error(
            bkashResult.message || "Failed to initialize bKash payment",
          );
        }
      } catch (bkashError) {
        console.error("bKash payment initialization failed:", bkashError);
        // Continue with COD-like behavior or return error
        return createSuccessResponse(
          null,
          StatusCodes.BAD_REQUEST,
          "Failed to initialize bKash payment. Please try again.",
        );
      }
    }

    console.log(
      `🔍 Final API response - order_id: ${order._id}, offers:`,
      offersResponse,
    );
    const response = createSuccessResponse({
      order_id: order._id,
      offers: offersResponse.length > 0 ? offersResponse : undefined,
    });
    response.cookies.set(
      ORDER_ACCESS_COOKIE,
      createOrderAccessToken(order._id.toString(), customer._id.toString()),
      {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 86400,
        path: "/",
      },
    );
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
