import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { OrderCreateSchema } from "@/features/admin/orders/validation/orderValidation";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import mongoose from "mongoose";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import { CustomerTagModel } from "@/features/admin/generalSettings/customerTag/schema/customerTagModel";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { CouponModel } from "@/features/admin/coupons/schema/coupon.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { z } from "zod";

function parseDate(dateStr: string | null | undefined, fallback: Date) {
  if (!dateStr) return fallback;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? fallback : d;
}

// Form data validation schema to match CreateOrderForm structure
const orderFormSchema = z.object({
  // Customer Information
  mobile: z.string().min(11, "Mobile number must be at least 11 digits"),
  alternativeNumber: z.string().optional(),
  name: z.string().min(1, "Name is required"),
  email: z.string().optional(),
  address: z.string().min(1, "Address is required"),
  district: z.string().min(1, "District is required"),
  orderSource: z.string().optional(),
  orderTag: z.string().optional(),
  customerTag: z.string().optional(),

  // Products
  products: z
    .array(
      z.object({
        productId: z.string().min(1, "Product variant is required"),
        variantId: z.string().min(1, "Product variant is required"),
        name: z.string(),
        sku: z.string(),
        quantity: z.number().min(1, "Quantity must be greater than 0"),
        unitPrice: z.number().min(0, "Price must be positive"),
        discount: z.number().min(0).optional(),
        discountType: z.enum(["amount", "percentage"]).optional(),
        subtotal: z.number().optional(),
      })
    )
    .min(1, "At least one product is required"),

  // Order Details
  orderStatus: z.string().min(1, "Order status is required"),
  orderNote: z.string().optional(),
  staffNote: z.string().optional(),
  packingNote: z.string().optional(),

  // Summary
  date: z.string().min(1, "Date is required"),
  referenceNo: z.string().optional(),
  subtotal: z.number().optional(),
  discountAmount: z.number().min(0).optional(),
  discountType: z.enum(["amount", "percentage"]).optional(),
  shipping: z.number().min(0).optional(),
  grandTotal: z.number().optional(),
  advancePayment: z.number().min(0).optional(),
  courierChargedToMe: z.number().optional(),
});

// Transform form data to API schema format
async function transformFormDataToOrderData(formData: any, session: any) {
  // Normalize and validate Bangladeshi phone numbers
  const localMsisdn = formData.mobile.replace(/^\+88/, "");
  if (!/^(01[3-9]\d{8})$/.test(localMsisdn)) {
    return createSuccessResponse(
      null,
      StatusCodes.BAD_REQUEST,
      "Invalid Bangladeshi phone number."
    );
  }
  const normalizedPhone = "+88" + localMsisdn;
  console.log("Normalized Phone:", normalizedPhone);
  console.log("Form Data Mobile:", formData);
  // Find or create customer
  let customer = await CustomerModel.findOne({ phone: normalizedPhone });
  console.log("Customer found:", customer);
  if (!customer) {
    // Validate required fields
    if (!formData.address || formData.address.trim() === "") {
      throw new BadRequestError("Address is required for customer creation");
    }
    if (!formData.district || formData.district.trim() === "") {
      throw new BadRequestError("District is required for customer creation");
    }

    // Create new customer with proper field handling
    const customerData = {
      name: formData.name.trim(),
      phone: normalizedPhone,
      alternative_phone:
        formData.alternativeNumber && formData.alternativeNumber.trim() !== ""
          ? formData.alternativeNumber.trim()
          : undefined,
      email:
        formData.email && formData.email.trim() !== ""
          ? formData.email.trim()
          : undefined,
      address: formData.address.trim(),
      district: formData.district.trim(),
      status: "active" as const,
      customer_tag:
        formData.customerTag && formData.customerTag.trim() !== ""
          ? new mongoose.Types.ObjectId(formData.customerTag)
          : undefined,
      total_order: 1,
    };

    console.log("Creating customer with data:", customerData);
    customer = new CustomerModel(customerData);
    await customer.save();
    console.log("Customer created successfully:", customer._id);
  } else {
    // Update total_order count
    customer.total_order = (customer.total_order || 0) + 1;
    await customer.save();
  }

  // Find default payment method (COD)
  let paymentMethod = await PaymentGatewayModel.findOne({
    type: "cod",
    status: "active",
  });

  if (!paymentMethod) {
    throw new BadRequestError(
      "No active payment method found. Please set up COD payment method."
    );
  }

  // Transform order data - exclude customer field from validation and convert ObjectIds to strings
  const orderData = {
    phone: formData.mobile,
    name: formData.name,
    email: formData.email || undefined,
    address: formData.address,
    shipping_address: formData.address,
    district: formData.district,
    order_source: formData.orderSource ? formData.orderSource.toString() : null,
    order_tag: formData.orderTag ? formData.orderTag.toString() : null,
    customer_tag: formData.customerTag ? formData.customerTag.toString() : null,
    order_status: formData.orderStatus,
    payment_method: (
      paymentMethod as { _id: mongoose.Types.ObjectId }
    )._id.toString(), // Convert ObjectId to string
    payment_status: "unpaid" as const,
    order_note: formData.orderNote || null,
    staff_note: formData.staffNote || null,
    packaging_note: formData.packingNote || null,
    reference_no: formData.referenceNo || null,
    shipping_charge: Math.round((formData.shipping || 0) * 100), // Convert to cents
    subtotal: Math.round((formData.subtotal || 0) * 100),
    discount_type:
      formData.discountType === "percentage" ? "percentage" : "amount",
    discount_amount: Math.round((formData.discountAmount || 0) * 100),
    grand_total: Math.round((formData.grandTotal || 0) * 100),
    advance_payment: Math.round((formData.advancePayment || 0) * 100),
    due_amount: Math.round(
      ((formData.grandTotal || 0) - (formData.advancePayment || 0)) * 100
    ),
    courier_charge_to_me: Math.round((formData.courierChargedToMe || 0) * 100),
    created_by: session.user.id?.toString() || null, // Convert to string if exists
  };

  // Transform items
  const items = formData.products.map((product: any) => ({
    product_variant_id: product.variantId,
    quantity: product.quantity,
    unit_price: Math.round(product.unitPrice * 100), // Convert to cents
    subtotal: Math.round((product.subtotal || 0) * 100),
    discount_type:
      product.discountType === "percentage"
        ? "percentage"
        : product.discount
          ? "amount"
          : "none",
    discount_amount: Math.round((product.discount || 0) * 100),
    grand_total: Math.round((product.subtotal || 0) * 100),
  }));

  return { orderData, items, customerId: customer._id };
}

// Reduce stock when order status is 'in_courier'
async function reduceProductStock(items: any[], orderStatus: string) {
  if (orderStatus === "in_courier") {
    for (const item of items) {
      await ProductVariantModel.findByIdAndUpdate(
        item.product_variant_id,
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    const body = await request.json();

    // Validate form data
    const formData = orderFormSchema.parse(body);

    // Transform form data to API schema format
    const transformedResult = await transformFormDataToOrderData(
      formData,
      session
    );
    // If transformFormDataToOrderData returns an error response, return it early
    if ("status" in transformedResult && "json" in transformedResult) {
      return transformedResult;
    }
    const { orderData, items, customerId } = transformedResult;

    // // Debug: Log the data being validated
    // console.log("Order data for validation:", {
    //   ...orderData,
    //   items: items,
    // });

    // Validate transformed data against API schema
    const validated = OrderCreateSchema.parse({
      ...orderData,
      items: items,
    });

    // Create order (add customer field back)
    const { items: validatedItems, ...validatedOrderData } = validated;
    const order = new OrderModel({
      ...validatedOrderData,
      customer: customerId,
    });
    await order.save();

    // Create order items
    const itemDocs = await Promise.all(
      validatedItems.map(async (item) => {
        const itemDoc = new OrderItemModel({ ...item, order_id: order._id });
        await itemDoc.save();
        return itemDoc.toJSON();
      })
    );

    // Reduce stock if order status is 'in_courier'
    await reduceProductStock(validatedItems, formData.orderStatus);

    // Populate order with related data
    const populatedOrder = await OrderModel.findById(order._id)
      .populate({
        path: "customer",
        select: "name phone email",
        model: CustomerModel,
      })
      .populate({
        path: "order_source",
        select: "name",
        model: OrderSourceModel,
      })
      .populate({
        path: "order_tag",
        select: "name color",
        model: OrderTagModel,
      })
      .populate({
        path: "customer_tag",
        select: "name",
        model: CustomerTagModel,
      })
      .populate({
        path: "payment_method",
        select: "title type",
        model: PaymentGatewayModel,
      })
      .lean();

    // Attach items to order response
    const responseOrder = {
      ...populatedOrder,
      items: itemDocs,
      // Convert cents back to dollars for response
      subtotal: (populatedOrder?.subtotal || 0) / 100,
      discount_amount: (populatedOrder?.discount_amount || 0) / 100,
      grand_total: (populatedOrder?.grand_total || 0) / 100,
      advance_payment: (populatedOrder?.advance_payment || 0) / 100,
      due_amount: (populatedOrder?.due_amount || 0) / 100,
      shipping_charge: (populatedOrder?.shipping_charge || 0) / 100,
      courier_charge_to_me: (populatedOrder?.courier_charge_to_me || 0) / 100,
    };

    return createSuccessResponse(
      responseOrder,
      StatusCodes.CREATED,
      "Order created successfully."
    );
  } catch (error) {
    console.error("Order creation error:", error);
    return handleApiError(error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    await connectToDatabase();
    console.log(mongoose.modelNames()); // Should include "OrderSource", "Order", "OrderItem", etc.
    const url = new URL(request.url);
    const params = url.searchParams;

    // Default: last 30 days
    const now = new Date();
    const defaultFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const createdFrom = parseDate(params.get("created_from"), defaultFrom);
    const createdTo = parseDate(params.get("created_to"), now);
    const courierFrom = params.get("courier_from")
      ? parseDate(params.get("courier_from"), defaultFrom)
      : undefined;
    const courierTo = params.get("courier_to")
      ? parseDate(params.get("courier_to"), now)
      : undefined;

    // Filters
    const filter: any = {
      createdAt: { $gte: createdFrom, $lte: createdTo },
    };
    if (courierFrom || courierTo) {
      filter.courier_submitted_at = {};
      if (courierFrom) filter.courier_submitted_at.$gte = courierFrom;
      if (courierTo) filter.courier_submitted_at.$lte = courierTo;
    }
    if (params.get("assigned_to"))
      filter.assigned_to = params.get("assigned_to");
    if (params.get("order_status"))
      filter.order_status = params.get("order_status");
    if (params.get("order_source"))
      filter.order_source = params.get("order_source");
    if (params.get("order_tag")) filter.order_tag = params.get("order_tag");
    if (params.get("courier")) filter.courier = params.get("courier");
    if (params.get("courier_status"))
      filter.courier_status = params.get("courier_status");
    if (params.get("courier_charge_to_me"))
      filter.courier_charge_to_me = Number(params.get("courier_charge_to_me"));
    if (params.get("district")) filter.district = params.get("district");
    if (params.get("payment_status"))
      filter.payment_status = params.get("payment_status");

    // Pagination
    const page = Number(params.get("page")) || 1;
    const limit = Number(params.get("limit")) || 20;
    const skip = (page - 1) * limit;

    // Product variant filter (via items)
    let orderIdsWithProductVariant: string[] | undefined = undefined;
    if (params.get("product_variant_id")) {
      const items = await OrderItemModel.find(
        { product_variant_id: params.get("product_variant_id") },
        "order_id"
      );
      orderIdsWithProductVariant = items.map((item: any) =>
        String(item.order_id)
      );
      if (orderIdsWithProductVariant.length > 0) {
        filter._id = { $in: orderIdsWithProductVariant };
      } else {
        // No orders match, return empty
        return createSuccessResponse({ data: [], total: 0, page, limit });
      }
    }

    // Query
    const total = await OrderModel.countDocuments(filter);
    const orders = await OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: "order_source", model: OrderSourceModel })
      .populate({ path: "order_tag", model: OrderTagModel })
      .populate({ path: "customer_tag", model: CustomerTagModel })
      .populate({ path: "assigned_to", model: AdminModel })
      .populate({ path: "assign_by", model: AdminModel })
      .populate({ path: "coupon_id", model: CouponModel })
      .populate({ path: "items", model: OrderItemModel });
    // .populate(
    //   "order_source order_tag customer_tag assigned_to assign_by coupon_id items"
    // );

    return createSuccessResponse({ data: orders, total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
}
