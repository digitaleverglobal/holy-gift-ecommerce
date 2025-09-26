import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  OrderItemModel,
  OrderModel,
} from "@/features/admin/orders/schema/orderSchema";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import {
  AdminModel,
  ProductModel,
  ProductVariantModel,
} from "@/database/models";
import { FraudCheckResult } from "@/features/admin/fraud-checker/components/FraudCheckerPage";

function parseDate(dateStr: string | null | undefined, fallback: Date) {
  if (!dateStr) return fallback;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? fallback : d;
}
const fetchCourierHistory = async (
  mobileNumber: string
): Promise<FraudCheckResult> => {
  await new Promise((resolve) => setTimeout(resolve, 15));
  return {
    mobile_number: mobileNumber,
    total_parcels: 47,
    total_delivered: 38,
    total_cancel: 9,
    apis: {
      Pathao: {
        total_parcels: 15,
        total_delivered_parcels: 12,
        total_cancelled_parcels: 3,
      },
      Steadfast: {
        total_parcels: 12,
        total_delivered_parcels: 10,
        total_cancelled_parcels: 2,
      },
      RedX: {
        total_parcels: 10,
        total_delivered_parcels: 8,
        total_cancelled_parcels: 2,
      },
      Paperfly: {
        total_parcels: 10,
        total_delivered_parcels: 8,
        total_cancelled_parcels: 2,
      },
    },
  };
};
export async function GET(request: NextRequest) {
  console.log("GET request received /API");
  try {
    await connectToDatabase();
    const url = new URL(request.url);
    const params = url.searchParams;

    // Default values for all expected keys
    const now = new Date();
    const defaults = {
      from: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      to: now.toISOString(),
      page: "1",
      status: "",
      orderSource: "",
      orderTag: "",
      orderCourier: "",
      courierSubmittedAtFrom: "",
      courierSubmittedAtTo: "",
      employee: "",
      courierStatus: "",
      productSlugs: "",
      courierSuccessRate: "",
      paymentStatus: "",
      courierCharged: "",
      district: "",
      duplicateOrder: "false",
      query: "",
      limit: "10",
    };

    type DefaultKeys = keyof typeof defaults;

    // Merge defaults with actual query params
    const merged: typeof defaults = { ...defaults };
    for (const key in defaults) {
      const val = params.get(key);
      if (val !== null) merged[key as DefaultKeys] = val;
    }

    // Build filter object
    const filter: any = {};
    // Date range
    // filter.createdAt = {
    //   $gte: parseDate(merged.from, new Date(defaults.from)),
    //   $lte: parseDate(merged.to, new Date(defaults.to)),
    // };
    // Status
    // if (merged.status) filter.order_status = { $in: merged.status.split(",") };
    // if (merged.orderSource)
    //   filter.order_source = { $in: merged.orderSource.split(",") };
    // if (merged.orderTag) filter.order_tag = { $in: merged.orderTag.split(",") };
    // if (merged.orderCourier && merged.orderCourier !== "All Courier")
    //   filter.courier = merged.orderCourier;
    // if (merged.employee) filter.assigned_to = merged.employee;
    // if (merged.courierStatus)
    //   filter.courier_status = { $in: merged.courierStatus.split(",") };
    // if (merged.paymentStatus) filter.payment_status = merged.paymentStatus;
    // if (merged.courierCharged) filter.courier_charged = merged.courierCharged;
    // if (merged.district) filter.district = merged.district;
    // if (merged.duplicateOrder)
    //   filter.duplicate_order = merged.duplicateOrder === "true";
    // // Courier submitted at
    // if (merged.courierSubmittedAtFrom || merged.courierSubmittedAtTo) {
    //   filter.courier_submitted_at = {};
    //   if (merged.courierSubmittedAtFrom)
    //     filter.courier_submitted_at.$gte = parseDate(
    //       merged.courierSubmittedAtFrom,
    //       new Date(defaults.from)
    //     );
    //   if (merged.courierSubmittedAtTo)
    //     filter.courier_submitted_at.$lte = parseDate(
    //       merged.courierSubmittedAtTo,
    //       new Date(defaults.to)
    //     );
    // }
    // // Product slugs
    // if (merged.productSlugs)
    //   filter.product_slugs = { $in: merged.productSlugs.split(",") };

    // // Search by keyword (query param)
    // if (merged.query) {
    //   const keyword = merged.query.trim();
    //   filter.$or = [
    //     { name: { $regex: keyword, $options: "i" } },
    //     { phone: { $regex: keyword, $options: "i" } },
    //     { invoiceId: { $regex: keyword, $options: "i" } },
    //     { address: { $regex: keyword, $options: "i" } },
    //   ];
    // }

    // Pagination
    const page = Number(merged.page) || 1;
    const limit = Number(params.get("limit")) || 10;
    const skip = (page - 1) * limit;

    // Query
    const total = await OrderModel.countDocuments(filter);
    const orders = await OrderModel.find(filter)
      .populate({
        path: "customer",
        model: CustomerModel,
        select:
          "name phone alternative_phone email address district customer_tag total_order total_completed_order",
        // populate: {
        //   path: "customer_tag",
        //   model: CustomerTagModel,
        //   select: "name _id",
        // },
      })
      .populate({
        path: "order_source",
        model: OrderSourceModel,
        select: "name _id description is_active", // add more fields if you need
      })
      .populate({
        path: "items", // virtual field
        model: OrderItemModel,
        select:
          "quantity unit_price subtotal grand_total return_quantity return_status",
        populate: {
          path: "product_variant_id",
          model: ProductVariantModel,
          select: "SKU regular_price special_price stock image_url product_id",
          populate: {
            path: "product_id", // nested inside ProductVariant
            model: ProductModel,
            select:
              "title slug images regular_price special_price category_id brand",
          },
        },
      })
      .populate({
        path: "created_by",
        model: AdminModel, // 🔹 reference to your Admin model
        select: "name email role", // add fields you want
      })
      // .populate({
      //   path: "order_tag",
      //   model: OrderTagModel,
      //   select: "name _id",
      // })
      // .populate({
      //   path: "customer_tag",
      //   model: CustomerTagModel,
      //   select: "name _id",
      // })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(10);
    const orderWith = await (async () => {
      // Step 1: collect unique phones
      const uniquePhones = Array.from(
        new Set(
          orders
            .map((o) =>
              typeof o.customer === "object" && o.customer
                ? (o.customer as any).phone
                : undefined
            )
            .filter(Boolean) as string[]
        )
      );

      // Step 2: fetch courier history in parallel, store in a map
      const historyMap = new Map<string, any>();
      await Promise.all(
        uniquePhones.map(async (phone) => {
          const history = await fetchCourierHistory(phone);
          historyMap.set(phone, history);
        })
      );

      // Step 3: map back to orders
      return orders.map((order) => {
        const phone =
          typeof order.customer === "object" && order.customer
            ? (order.customer as any).phone
            : undefined;

        if (!phone) return order;

        const courierHistory = historyMap.get(phone);

        return courierHistory?.mobile_number
          ? {
              ...(order.toObject?.() ?? order),
              courier_history: courierHistory,
            }
          : order;
      });
    })();

    return createSuccessResponse({ data: orderWith, total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
}
