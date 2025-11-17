import { connectToDatabase } from "@/database/db";
import { ProductModel, ProductVariantModel } from "@/database/models";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { DeliveryChargeModel } from "@/features/admin/deliveryPartners/schema/deliveryChargeSchema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { IncompleteOrderNoteModel } from "@/features/admin/orders/schema/IncompleteORderNoteSchema";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";

import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { StatusCodes } from "http-status-codes";
import { Types } from "mongoose";
import { NextRequest } from "next/server";
import z from "zod";
import { fetchCourierHistory } from "../route";

// ---------------- Validation Schema ----------------
const orderValidationSchema = z.object({
  phone: z.string().min(11, "Phone number must be at least 11 digits"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  address: z.string().optional(),
  name: z.string().optional(),
  district: z.string().optional(),
  city: z.string().optional(),
  thana: z.string().optional(),
  area_village: z.string().optional(),
  product_variant_id: z.string(),
  quantity: z.number().min(1),
  unit_price: z.number().min(0),
  order_source: z.string().nullable().optional(),
  order_tag: z.string().nullable().optional(),
  customer_tag: z.string().nullable().optional(),
  payment_method: z
    .string()
    .refine(
      (val) => ["cod", "bkash", "sslcommerz"].includes(val),
      "Invalid payment method"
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
        "Invalid Bangladeshi phone number."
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
      { new: true, upsert: true, setDefaultsOnInsert: true }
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
        "Product variant not found"
      );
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
    let status = "new";
    const orderSource = await OrderSourceModel.findOne({
      is_default: true,
    });
    // check if there's already a pending order for this customer
    const existing = await IncompleteOrderModel.findOne({
      customer: customer._id,
      status: { $in: ["pending", "new"] },
    });

    if (existing?.status === "pending") {
      status = "pending";
    }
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
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return createSuccessResponse(incompleteOrder);
  } catch (error) {
    return handleApiError(error);
  }
}
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const url = new URL(req.url);
    const params = url.searchParams;
    await IncompleteOrderNoteModel.find();
    // ------------------ Filters ------------------
    const filter: any = {};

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
            "Invalid 'from' date format."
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
            "Invalid 'to' date format."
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
    }

    // Employee filter
    const employee = params.get("employee");
    if (employee && employee.toLowerCase() !== "all") {
      if (employee.toLowerCase() === "unassigned") {
        filter.assign_to = null;
      } else {
        filter.assign_to = employee;
      }
    }

    // ------------------ Pagination ------------------
    const page = Math.max(1, parseInt(params.get("page") || "1", 10));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(params.get("limit") || "10", 10))
    );
    const skip = (page - 1) * limit;

    // ------------------ Query Search ------------------
    const query = params.get("query");

    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escapedQuery, "i");

      const pipeline: any[] = [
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
        // Match conditions including search
        {
          $match: {
            ...filter,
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
            ...filter,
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

    // Calculate courier history for each customer using external API
    const courierHistoryMap = new Map();

    // Fetch courier history for each unique customer phone number
    const uniquePhones = new Set(
      allOrdersRaw.map((order: any) => order.customer?.phone).filter(Boolean)
    );

    if (uniquePhones.size > 0) {
      const courierHistoryPromises = Array.from(uniquePhones).map(
        async (phone) => {
          const history = await fetchCourierHistory(phone as string);
          return { phone, history };
        }
      );

      const courierHistoryResults = await Promise.all(courierHistoryPromises);

      courierHistoryResults.forEach(({ phone, history }) => {
        courierHistoryMap.set(phone, {
          total_delivered: history.total_delivered,
          total_cancel: history.total_cancel,
        });
      });
    }

    const allOrders = allOrdersRaw.map((order: any) => {
      const customerPhone = order.customer?.phone;
      const courierHistory = customerPhone
        ? courierHistoryMap.get(customerPhone)
        : null;

      return {
        ...order,
        order_source: order.order_source?.name || null,
        customer: order.customer
          ? {
              ...order.customer,
              courier_history: courierHistory || {
                total_delivered: 0,
                total_cancel: 0,
              },
            }
          : null,
      };
    });

    return createSuccessResponse({
      data: allOrders,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
