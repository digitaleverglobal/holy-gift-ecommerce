import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  PreOrderModel,
  PreOrderItemModel,
} from "@/features/admin/preOrder/schema/preOrderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { UserModel } from "@/features/auth/schema/user.schema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { InvoiceSettingsModel } from "@/features/admin/invoice/schema/invoiceSettingsSchema";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import mongoose from "mongoose";
import handleZodError from "@/utils/handleZodError";

// Generate invoice ID with prefix from settings
async function generateInvoiceId(): Promise<string> {
  try {
    const invoiceSettings = await InvoiceSettingsModel.findOne();
    const orderPrefix = invoiceSettings?.order_prefix || "";
    const timestamp = Date.now().toString().slice(-6);

    if (orderPrefix && orderPrefix.trim() !== "") {
      return `${orderPrefix}-${timestamp}`;
    }

    return timestamp;
  } catch (error) {
    console.error("Error fetching invoice settings:", error);
    return Date.now().toString().slice(-6);
  }
}

const createPreOrderSchema = z.object({
  customer: z.object({
    name: z.string().min(1, "Customer name is required"),
    phone: z.string().min(11, "Phone number must be at least 11 digits"),
    alternative_phone: z.string().optional(),
    address: z.string().min(1, "Address is required"),
    district: z.string().min(1, "District is required"),
    thana: z.string().optional(),
  }),
  items: z
    .array(
      z.object({
        product_variant_id: z.string().min(1, "Product variant ID is required"),
        quantity: z.number().min(1, "Quantity must be at least 1"),
        unit_price: z.number().min(0, "Unit price must be at least 0"),
      })
    )
    .min(1, "At least one item is required"),
  followup_date: z.string().optional(),
  followup_notes: z.string().optional(),
  order_source: z.string().optional(),
  order_tag: z.string().optional(),
  paid_amount: z.number().min(0).default(0),
  payment_note: z.string().optional(),
});

// GET - Fetch pre-orders with filtering and pagination
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      const url = new URL(request.url);
      const params = url.searchParams;
      const page = Math.max(1, Number(params.get("page") || 1));
      const limit = Math.min(100, Math.max(1, Number(params.get("limit") || 10)));

      return createSuccessResponse({
        preOrders: [],
        meta: {
          total: 0,
          page,
          limit,
          totalPages: 0,
          hasNext: false,
          hasPrev: false,
        },
      });
    }

    await connectToDatabase();
    const url = new URL(request.url);
    const params = url.searchParams;

    // Pagination
    const page = Math.max(1, Number(params.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(params.get("limit") || 10)));

    // Build filter object
    const filter: any = {};

    // Search filter
    const search = params.get("search");
    if (search) {
      const customerIds = await CustomerModel.find({
        $or: [
          { name: { $regex: search, $options: "i" } },
          { phone: { $regex: search, $options: "i" } },
          { alternative_phone: { $regex: search, $options: "i" } },
        ],
      }).distinct("_id");

      filter.$or = [
        { invoice_id: { $regex: search, $options: "i" } },
        { reference_no: { $regex: search, $options: "i" } },
        { customer: { $in: customerIds } },
      ];
    }

    // Date range filters
    if (params.get("created_from") && params.get("created_to")) {
      const createdFrom = new Date(params.get("created_from")!);
      const createdTo = new Date(params.get("created_to")!);
      createdTo.setHours(23, 59, 59, 999);
      filter.createdAt = { $gte: createdFrom, $lte: createdTo };
    }

    if (params.get("confirmed_from") && params.get("confirmed_to")) {
      const confirmedFrom = new Date(params.get("confirmed_from")!);
      const confirmedTo = new Date(params.get("confirmed_to")!);
      confirmedTo.setHours(23, 59, 59, 999);
      filter.confirmed_date = { $gte: confirmedFrom, $lte: confirmedTo };
    }

    if (params.get("followup_from") && params.get("followup_to")) {
      const followupFrom = new Date(params.get("followup_from")!);
      const followupTo = new Date(params.get("followup_to")!);
      followupTo.setHours(23, 59, 59, 999);
      filter.followup_date = { $gte: followupFrom, $lte: followupTo };
    }

    // Status filter
    if (
      params.get("followup_status") &&
      params.get("followup_status") !== "any"
    ) {
      filter.followup_status = params.get("followup_status");
    }

    // Star lead filter
    if (params.get("is_star_lead") && params.get("is_star_lead") !== "any") {
      filter.is_star_lead = params.get("is_star_lead") === "true";
    }

    // Employee filter
    if (params.get("assigned_to")) {
      filter.assigned_to = params.get("assigned_to");
    }

    // Order source filter
    if (params.get("order_source")) {
      filter.order_source = params.get("order_source");
    }

    // Order tag filter
    if (params.get("order_tag")) {
      filter.order_tag = params.get("order_tag");
    }

    // Minimum order count filter
    if (params.get("min_order_count")) {
      const customerIds = await CustomerModel.find({
        total_order: { $gte: Number(params.get("min_order_count")) },
      }).distinct("_id");
      filter.customer = { ...filter.customer, $in: customerIds };
    }

    const total = await PreOrderModel.countDocuments(filter);
    const preOrders = await PreOrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({
        path: "customer",
        model: CustomerModel,
        select:
          "name phone alternative_phone address district total_order total_completed_order",
      })
      .populate({
        path: "assigned_to",
        model: UserModel,
        select: "name email",
      })
      .populate({
        path: "order_source",
        select: "name",
      })
      .populate({
        path: "order_tag",
        select: "name",
      })
      .lean();

    return createSuccessResponse({
      preOrders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST - Create new pre-order
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    const body = await request.json();

    // Validate request body
    const validated = await validateRequestBody(
      { json: async () => body } as any,
      createPreOrderSchema
    );

    const { customer: customerData, items, ...preOrderData } = validated;

    // Normalize phone number
    const normalizedPhone = customerData.phone.startsWith("+88")
      ? customerData.phone
      : `+88${customerData.phone.replace(/^0/, "")}`;

    // Find or create customer
    let customer = await CustomerModel.findOne({ phone: normalizedPhone });
    if (!customer) {
      customer = await CustomerModel.create({
        ...customerData,
        phone: normalizedPhone,
        total_order: 0,
        total_completed_order: 0,
      });
    } else {
      // Update customer info if provided
      await CustomerModel.findByIdAndUpdate(customer._id, {
        name: customerData.name,
        address: customerData.address,
        district: customerData.district,
        thana: customerData.thana,
        alternative_phone: customerData.alternative_phone,
      });
    }

    // Calculate totals
    let subtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const variant = await ProductVariantModel.findById(
        item.product_variant_id
      );
      if (!variant) {
        throw new BadRequestError(
          `Product variant not found: ${item.product_variant_id}`
        );
      }

      const itemSubtotal = item.quantity * item.unit_price;
      subtotal += itemSubtotal;

      validatedItems.push({
        ...item,
        subtotal: itemSubtotal,
        grand_total: itemSubtotal,
      });
    }

    // Find a default payment gateway (COD for pre-orders)
    let defaultPaymentGateway = await PaymentGatewayModel.findOne({
      type: "cod",
      status: "active",
    });

    if (!defaultPaymentGateway) {
      // Create a default COD payment gateway if none exists
      defaultPaymentGateway = await PaymentGatewayModel.create({
        title: "Cash On Delivery",
        description: "Cash on Delivery payment method",
        status: "active",
        type: "cod",
        charge_option: "delivery_charge_only",
      });
    }

    // Generate invoice ID using settings
    const invoiceId = await generateInvoiceId();

    // Create pre-order
    const preOrder = new PreOrderModel({
      ...preOrderData,
      customer: customer._id,
      assigned_to: session.user.id,
      invoice_id: invoiceId,
      reference_no: `REF-${Date.now()}`,
      order_status: "pending",
      payment_method: defaultPaymentGateway._id, // Required field
      payment_status: preOrderData.paid_amount > 0 ? "partial" : "unpaid",
      shipping_address: customerData.address, // Required field
      district: customerData.district,
      thana: customerData.thana,
      order_type: "pre_order", // Specify order type
      subtotal,
      grand_total: subtotal,
      paid_amount: preOrderData.paid_amount || 0,
      due_amount: subtotal - (preOrderData.paid_amount || 0),
      followup_date: preOrderData.followup_date
        ? new Date(preOrderData.followup_date)
        : undefined,
      followup_status: "pending",
      is_star_lead: false,
      // Only include order_source and order_tag if they have valid values
      order_source: preOrderData.order_source || undefined,
      order_tag: preOrderData.order_tag || undefined,
    });

    await preOrder.save();

    // Create pre-order items
    const itemDocs = await Promise.all(
      validatedItems.map(async (item) => {
        const preOrderItem = new PreOrderItemModel({
          order_id: preOrder._id,
          product_variant_id: item.product_variant_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: item.subtotal,
          grand_total: item.grand_total,
        });
        await preOrderItem.save();
        return preOrderItem.toJSON();
      })
    );

    // Log activity
    // await logUserActivity(request, {
    //   userId: session.user.id,
    //   role: session.user.role || "admin",
    //   actionType: "create",
    //   entityType: "pre_order",
    //   entityId: preOrder._id.toString(),
    //   description: `Created pre-order ${preOrder.invoice_id}`,
    //   ipAddress: "",
    //   userAgent: "",
    // });

    return createSuccessResponse(
      {
        preOrder: preOrder.toJSON(),
        items: itemDocs,
      },
      StatusCodes.CREATED,
      "Pre-order created successfully"
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return handleZodError(error);
    }
    return handleApiError(error);
  }
}
