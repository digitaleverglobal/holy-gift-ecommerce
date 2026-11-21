import { connectToDatabase } from "@/database/db";
import { ProductModel, ProductVariantModel } from "@/database/models";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { DeliveryChargeModel } from "@/features/admin/deliveryPartners/schema/deliveryChargeSchema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { IncompleteOrderNoteModel } from "@/features/admin/orders/schema/IncompleteORderNoteSchema";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import { hasRecentPlacedOrderForVariant } from "@/lib/orders/incompleteOrderCleanup";

import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { StatusCodes } from "http-status-codes";
import { Types } from "mongoose";
import { NextRequest } from "next/server";
import z from "zod";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

// ---------------- Validation Schema ----------------
const orderValidationSchema = z.object({
  phone: z.string().min(11, "Phone number must be at least 11 digits"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  address: z.string().optional(),
  name: z.string().optional(),
  district: z.string().optional(),
  city: z.string().optional(),
  thana: z.string().optional(),
  product_variant_id: z.string(),
  quantity: z.number().min(1),
  unit_price: z.number().min(0),
  order_source: z.string().nullable().optional(),
  order_tag: z.string().nullable().optional(),
  customer_tag: z.string().nullable().optional(),
  payment_method: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || ["cod", "bkash", "sslcommerz"].includes(val),
      "Invalid payment method",
    ),
  delivery_location: z.enum(["inside_dhaka", "outside_dhaka"]),
});

// ---------------- API Route ----------------
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const payload = await validateRequestBody(request, orderValidationSchema);

    // ---------------- Normalize Phone ----------------
    const localMsisdn = payload.phone
      .replace("-", "")
      .replace("+", "")
      .replace(" ", "")
      .replace(/^\+88/, "");

    if (!/^(01[3-9]\d{8})$/.test(localMsisdn)) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid Bangladeshi phone number.",
      );
    }
    const normalizedPhone = "+88" + localMsisdn;

    // ---------------- Upsert Customer ----------------
    const customer = await CustomerModel.findOneAndUpdate(
      { phone: normalizedPhone },
      {
        $set: {
          name: payload.name,
          email: payload.email || ``,
        },
        // $inc: { total_order: 1 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    // ---------------- Client IP ----------------
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      undefined;
    const userAgent = request.headers.get("user-agent") || "Unknown";

    const variantExist = await ProductVariantModel.countDocuments({
      _id: payload?.product_variant_id,
    });
    if (!variantExist) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Product variant not found",
      );
    }
    // The checkout form captures incomplete orders with a debounced request,
    // which can arrive after the order itself was placed. A completed
    // checkout is not an incomplete order, so drop that late capture.
    if (
      await hasRecentPlacedOrderForVariant({
        customerId: customer._id,
        variantId: payload.product_variant_id,
      })
    ) {
      return createSuccessResponse(null);
    }

    // ---------------- Create / Update Incomplete Order ----------------
    // Check duplicate by IP
    const existingIpOrder = await IncompleteOrderModel.exists({
      product_variant_id: payload?.product_variant_id,
      user_ip: clientIp,
      status: { $nin: ["new", "pending"] }, // not new or pending
    });

    // Check duplicate by Phone
    const existingPhoneOrder = await IncompleteOrderModel.exists({
      product_variant_id: payload?.product_variant_id,
      phone: normalizedPhone,
      status: { $nin: ["new", "pending"] },
    });

    const duplicate_ip = !!existingIpOrder;
    const duplicate_phone = !!existingPhoneOrder;
    // A newly captured incomplete order always starts as "new". ("pending" is
    // a status from an earlier design — it is not in the schema enum, so no
    // document can hold it; the queries below still tolerate it in case old
    // records exist.)
    const status = "new";
    const orderSource = await OrderSourceModel.findOne({
      is_default: true,
    });
    const incompleteOrder = await IncompleteOrderModel.findOneAndUpdate(
      {
        customer: customer._id,
        status: { $in: ["pending", "new"] },
        product_variant_id: payload?.product_variant_id,
      },
      {
        $set: {
          customer: customer._id,
          phone: normalizedPhone,
          product_variant_id: new Types.ObjectId(payload?.product_variant_id),
          quantity: payload?.quantity,
          unit_price: payload?.unit_price,
          address: payload.address,
          user_ip: clientIp,
          user_agent: userAgent,
          order_source: orderSource?._id,
          notes: "",
          duplicate_ip,
          duplicate_phone,
          status,
        },
        $setOnInsert: {
          assign_to: null,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    return createSuccessResponse(incompleteOrder);
  } catch (error) {
    return handleApiError(error);
  }
}
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    // Authenticate user for role-based access control
    // Try default getToken first, then fallback to alternate cookie name or Authorization header
    let token: any = await getToken({
      req: req as any,
      secret: env.NEXTAUTH_SECRET,
    });

    console.log("getToken initial:", !!token);
    // Log cookies header for debugging when token is null
    if (!token) {
      console.log("Request cookies:", req.headers.get("cookie"));
      // Retry without secure cookie inference
      try {
        token = await getToken({
          req: req as any,
          secret: env.NEXTAUTH_SECRET,
          secureCookie: false,
        });
        console.log("getToken retry secureCookie=false:", !!token);
      } catch (e) {
        console.warn("getToken retry secureCookie failed", e);
      }
    }

    // If still not found, try extracting from Authorization header (Bearer token)
    if (!token) {
      const auth = req.headers.get("authorization");
      if (auth && auth.startsWith("Bearer ")) {
        const raw = auth.split(" ")[1];
        try {
          token = await getToken({
            token: raw,
            secret: env.NEXTAUTH_SECRET,
          } as any);
          console.log("getToken from Authorization header:", !!token);
        } catch (e) {
          console.warn("getToken from Authorization failed", e);
        }
      }
    }

    if (!token || !token.user) {
      console.log("getToken final: null -> throwing AuthorizationError");
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const currentUser = token.user as any;

    // The incomplete-orders page itself is gated behind INCOMPLETE_ORDER_VIEW
    // (StrictUserPermissionsWrapper), but this API route previously only
    // checked "is logged in" - any authenticated admin could call it
    // directly. Enforce the same permission here.
    const viewPermissionCheck = await checkUserPermission(
      currentUser._id,
      PERMISSIONS.INCOMPLETE_ORDER.VIEW,
    );
    if (!viewPermissionCheck.hasPermission) {
      throw new AuthorizationError(
        "You do not have permission to view incomplete orders",
      );
    }
    console.log("Current User:", currentUser);
    const isSuperAdmin = currentUser.role === "superadmin" || currentUser.role === "masteradmin";
    console.log("Is Super Admin:", isSuperAdmin);

    // INCOMPLETE_ORDER_VIEW_ALL overrides only the assignment-based
    // visibility restriction below - it does not change which actions this
    // user can perform (those stay gated by their own permissions, e.g.
    // CONFIRM_ORDER/DELETE_ORDER), mirroring how ORDER_EVERYONE_ALL overrides
    // Order visibility without touching other Order permissions.
    const viewAllCheck = isSuperAdmin
      ? null
      : await checkUserPermission(
          currentUser._id,
          PERMISSIONS.INCOMPLETE_ORDER.VIEW_ALL,
        );
    const url = new URL(req.url);
    const params = url.searchParams;

    // A lookup opened from the navbar quick-search searches every incomplete
    // order, like the quick-search itself - but only when a search term is
    // present, so plain browsing stays limited to the employee's own orders.
    const isSearchLookup =
      params.get("scope") === "search" &&
      (params.get("query") || "").trim().length >= 2;
    const canViewAll =
      isSuperAdmin || !!viewAllCheck?.hasPermission || isSearchLookup;

    await IncompleteOrderNoteModel.find();
    // ------------------ Filters ------------------
    const filter: any = {};

    // Restrict results to orders assigned to the current user unless they
    // are a superadmin or hold INCOMPLETE_ORDER_VIEW_ALL.
    if (!canViewAll) {
      // Use $in to match either stored ObjectId or string representation
      try {
        console.log("Current User ID:", currentUser._id);
        const oid = new Types.ObjectId(currentUser._id);
        console.log("Current User ObjectId:", oid);
        filter.assign_to = { $in: [oid, String(currentUser._id)] };
        console.log("Filter assign_to set to:", filter.assign_to);
      } catch {
        filter.assign_to = String(currentUser._id);
      }
      console.log(
        "🔒 Access Control: Regular admin - only assigned incomplete orders visible",
      );
    } else {
      console.log(
        isSuperAdmin
          ? "✅ Access Control: Super admin - all incomplete orders visible"
          : "✅ Access Control: INCOMPLETE_ORDER_VIEW_ALL - all incomplete orders visible",
      );
    }

    console.log("Initial incomplete-order filter:", JSON.stringify(filter));

    // Date range filter for createdAt
    const from = params.get("from");
    const to = params.get("to");
    if (from || to) {
      filter.createdAt = {};
      if (from) {
        const fromDate = new Date(from);
        if (isNaN(fromDate.getTime())) {
          return createSuccessResponse(
            null,
            StatusCodes.BAD_REQUEST,
            "Invalid 'from' date format.",
          );
        }
        filter.createdAt.$gte = fromDate;
      }
      if (to) {
        const toDate = new Date(to);
        if (isNaN(toDate.getTime())) {
          return createSuccessResponse(
            null,
            StatusCodes.BAD_REQUEST,
            "Invalid 'to' date format.",
          );
        }
        toDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = toDate;
      }
    }

    // Status filter
    const status = params.get("status");
    if (status && status.toLowerCase() !== "all") {
      filter.status = { $regex: new RegExp(`^${status}$`, "i") };
    } else {
      // Confirming an incomplete order now deletes it. Rows marked "confirm"
      // by the previous behaviour stay out of the list (and the stats) so the
      // page only ever shows incomplete orders still awaiting action; they are
      // still reachable with an explicit ?status=confirm.
      filter.status = { $ne: "confirm" };
    }

    // Employee filter ("all" | "unassigned" | admin id). Only honoured for
    // users who may see every incomplete order - a restricted user's
    // `filter.assign_to` is already pinned to themselves above and must not be
    // widened by a query param.
    const employeeParam = (params.get("employee") || "").trim();
    if (canViewAll && employeeParam && employeeParam.toLowerCase() !== "all") {
      if (employeeParam.toLowerCase() === "unassigned") {
        // Matches both null and a missing field
        filter.assign_to = null;
      } else if (Types.ObjectId.isValid(employeeParam)) {
        // assign_to may be stored as an ObjectId or as its string form
        filter.assign_to = {
          $in: [new Types.ObjectId(employeeParam), employeeParam],
        };
      }
    }

    // Notes filter — Incomplete Orders and their notes live in separate
    // collections, so "Has Note"/"No Note" is expressed as an _id membership
    // filter built from IncompleteOrderNoteModel rather than a field that
    // exists on IncompleteOrder itself. Only queried when the filter is
    // actually applied, since the notes collection has no TTL and can grow
    // unbounded over time.
    const hasNoteParam = params.get("hasNote");
    if (hasNoteParam === "has_note" || hasNoteParam === "no_note") {
      const notedOrderIds =
        await IncompleteOrderNoteModel.distinct("incomplete_order");
      filter._id =
        hasNoteParam === "has_note"
          ? { $in: notedOrderIds }
          : { $nin: notedOrderIds };
    }

    // ------------------ Pagination ------------------
    const page = Math.max(1, parseInt(params.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(params.get("limit") || "10", 10));
    const skip = (page - 1) * limit;

    // ------------------ Query Search ------------------
    const query = params.get("query");

    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escapedQuery, "i");

      // The base filter runs first, against the raw documents: the lookups
      // below replace `assign_to` with the admin object, after which an
      // assign_to condition (employee filter / own-orders scope) can't match.
      const pipeline: any[] = [
        { $match: filter },
        // Lookup product variant
        {
          $lookup: {
            from: "productvariants", // MongoDB collection name
            localField: "product_variant_id",
            foreignField: "_id",
            as: "product_variant",
          },
        },
        {
          $unwind: {
            path: "$product_variant",
            preserveNullAndEmptyArrays: true,
          },
        },
        // Lookup product
        {
          $lookup: {
            from: "products", // MongoDB collection name
            localField: "product_variant.product_id",
            foreignField: "_id",
            as: "product_variant.product",
          },
        },
        {
          $unwind: {
            path: "$product_variant.product",
            preserveNullAndEmptyArrays: true,
          },
        },
        // Lookup customer
        {
          $lookup: {
            from: "customers", // MongoDB collection name
            localField: "customer",
            foreignField: "_id",
            as: "customer",
          },
        },
        {
          $unwind: { path: "$customer", preserveNullAndEmptyArrays: true },
        },
        // Lookup assign_to (admin)
        {
          $lookup: {
            from: "admins", // MongoDB collection name
            localField: "assign_to",
            foreignField: "_id",
            as: "assign_to",
          },
        },
        {
          $unwind: { path: "$assign_to", preserveNullAndEmptyArrays: true },
        },
        // Lookup order source
        {
          $lookup: {
            from: "ordersources", // MongoDB collection name
            localField: "order_source",
            foreignField: "_id",
            as: "order_source",
          },
        },
        {
          $unwind: { path: "$order_source", preserveNullAndEmptyArrays: true },
        },
        // Lookup notes
        {
          $lookup: {
            from: "incompleteordernotes", // MongoDB collection name
            localField: "_id",
            foreignField: "incomplete_order",
            as: "notes",
          },
        },
        // Lookup created_by for notes
        {
          $lookup: {
            from: "admins", // MongoDB collection name
            localField: "notes.created_by",
            foreignField: "_id",
            as: "notes_created_by",
          },
        },
        // Add fields for formatting
        {
          $addFields: {
            assign_to: {
              $cond: {
                if: { $ifNull: ["$assign_to", false] },
                then: {
                  _id: "$assign_to._id",
                  name: "$assign_to.name",
                  email: "$assign_to.email",
                  phone: "$assign_to.phone",
                },
                else: null,
              },
            },
            order_source: { $ifNull: ["$order_source.name", null] },
            product: "$product_variant.product",
            // Format notes with created_by info
            notes: {
              $map: {
                input: "$notes",
                as: "note",
                in: {
                  _id: "$$note._id",
                  content: "$$note.content",
                  created_by: {
                    $arrayElemAt: [
                      {
                        $filter: {
                          input: "$notes_created_by",
                          as: "admin",
                          cond: { $eq: ["$$admin._id", "$$note.created_by"] },
                        },
                      },
                      0,
                    ],
                  },
                  createdAt: "$$note.createdAt",
                  updatedAt: "$$note.updatedAt",
                },
              },
            },
          },
        },
        // Search match (base filter already applied above)
        {
          $match: {
            $or: [
              { phone: regex },
              { address: regex },
              { notes: regex },
              { "product.title": regex },
              { "customer.name": regex },
              { "customer.email": regex },
              { "notes.content": regex },
            ],
          },
        },
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ];

      const countPipeline: any[] = [
        { $match: filter },
        // Same lookups as main pipeline...
        {
          $lookup: {
            from: "productvariants",
            localField: "product_variant_id",
            foreignField: "_id",
            as: "product_variant",
          },
        },
        {
          $unwind: {
            path: "$product_variant",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "product_variant.product_id",
            foreignField: "_id",
            as: "product_variant.product",
          },
        },
        {
          $unwind: {
            path: "$product_variant.product",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "customers",
            localField: "customer",
            foreignField: "_id",
            as: "customer",
          },
        },
        {
          $unwind: { path: "$customer", preserveNullAndEmptyArrays: true },
        },
        {
          $lookup: {
            from: "incompleteordernotes",
            localField: "_id",
            foreignField: "incomplete_order",
            as: "notes",
          },
        },
        {
          $addFields: {
            product: "$product_variant.product",
          },
        },
        {
          $match: {
            $or: [
              { phone: regex },
              { address: regex },
              { notes: regex },
              { "product.title": regex },
              { "customer.name": regex },
              { "customer.email": regex },
              { "notes.content": regex },
            ],
          },
        },
        { $count: "total" },
      ];

      const [allOrders, countResult] = await Promise.all([
        IncompleteOrderModel.aggregate(pipeline),
        IncompleteOrderModel.aggregate(countPipeline),
      ]);

      const totalCount = countResult[0]?.total || 0;

      return createSuccessResponse({
        data: allOrders,
        pagination: {
          total: totalCount,
          page,
          limit,
          totalPages: Math.ceil(totalCount / limit),
        },
      });
    }

    // ------------------ Query Execution (No Search) ------------------
    console.log("Final incomplete-order filter:", JSON.stringify(filter));

    const [allOrdersRaw, totalCount] = await Promise.all([
      IncompleteOrderModel.find(filter)
        .populate("customer")
        .populate({
          path: "product_variant_id",
          populate: {
            path: "product_id",
            model: "Product",
          },
        })
        .populate("assign_to", "name email phone _id")
        .populate("order_source", "name")
        .populate({
          path: "notes",
          populate: {
            path: "created_by",
            select: "name email _id",
          },
          options: { sort: { createdAt: -1 } },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      IncompleteOrderModel.countDocuments(filter),
    ]);

    // Stats over the whole filtered set, computed inside MongoDB with one
    // $facet aggregation. This used to fetch every matching document and
    // reduce them in JavaScript, which made the database do (and ship) the
    // full work on every page view.
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [statsResult] = await IncompleteOrderModel.aggregate([
      { $match: filter },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                totalRevenue: {
                  $sum: {
                    $multiply: [
                      { $ifNull: ["$unit_price", 0] },
                      { $ifNull: ["$quantity", 0] },
                    ],
                  },
                },
                unassigned: {
                  $sum: {
                    // An assigned order has an ObjectId (or truthy value);
                    // null/missing means unassigned, like the JS `!assign_to`.
                    $cond: [
                      { $gt: [{ $ifNull: ["$assign_to", null] }, null] },
                      0,
                      1,
                    ],
                  },
                },
                newToday: {
                  $sum: { $cond: [{ $gte: ["$createdAt", today] }, 1, 0] },
                },
                duplicateIP: {
                  $sum: { $cond: [{ $eq: ["$duplicate_ip", true] }, 1, 0] },
                },
                duplicatePhone: {
                  $sum: { $cond: [{ $eq: ["$duplicate_phone", true] }, 1, 0] },
                },
              },
            },
          ],
          statusBreakdown: [
            {
              $group: {
                _id: { $ifNull: ["$status", "unknown"] },
                count: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]);

    const totals = statsResult?.totals?.[0];
    const totalRevenue = totals?.totalRevenue || 0;
    const unassigned = totals?.unassigned || 0;
    const newToday = totals?.newToday || 0;
    const duplicateIP = totals?.duplicateIP || 0;
    const duplicatePhone = totals?.duplicatePhone || 0;

    // Count by status
    const statusBreakdown = (statsResult?.statusBreakdown || []).reduce(
      (acc: Record<string, number>, item: { _id?: string; count: number }) => {
        acc[item._id || "unknown"] = item.count;
        return acc;
      },
      {} as Record<string, number>
    );

    // ⚡ COURIER HISTORY MOVED TO FRONTEND
    // Courier history is now fetched on the frontend for better performance
    // See: CourierHistoryDisplay component in the UI

    const allOrders = allOrdersRaw.map((order: any) => ({
      ...order,
      order_source: order.order_source?.name || null,
    }));

    console.log("Retrieved incomplete orders count:", allOrders.length);

    return createSuccessResponse({
      data: allOrders,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
      },
      stats: {
        total: totalCount,
        totalRevenue,
        unassigned,
        newToday,
        duplicateIP,
        duplicatePhone,
        withNotes: 0,
        statusBreakdown,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
