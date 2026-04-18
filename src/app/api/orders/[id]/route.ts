import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { connectToDatabase } from "@/database/db";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { CustomerTagModel } from "@/features/admin/generalSettings/customerTag/schema/customerTagModel";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { OrderNoteService } from "@/features/admin/orders/services/noteService";
import { OrderNoteModel } from "@/features/admin/orders/schema/noteSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { getServerAuthSession } from "@/lib/authOptions";

// Status transition mapping for validation
const STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: [
    "pending",
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  confirmed: [
    "confirmed",
    "processing",
    "hold",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  hold: [
    "hold",
    "pending",
    "processing",
    "confirmed",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  processing: [
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  in_courier: [
    "in_courier",
    "delivered",
    "completed",
    "pending_return",
    "returned",
    "damaged",
  ],
  cod_changed: [
    "in_courier",
    "delivered",
    "completed",
    "pending_return",
    "returned",
    "damaged",
  ],
  delivered: ["delivered", "completed"],
  completed: [], // No updates allowed
  cancelled: ["pending", "processing", "cancelled"],
  pending_return: [
    "pending_return",
    "delivered",
    "completed",
    "returned",
    "damaged",
  ],
  returned: ["completed", "returned", "damaged"],
  other: [
    "pending",
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
};

// Validation schemas
const OrderItemUpdateSchema = z.object({
  _id: z.string().optional(),
  product_variant_id: z.string(),
  quantity: z.number().min(1),
  unit_price: z.number().min(0),
  discount_type: z.enum(["percentage", "amount", "none"]).default("none"),
  discount_amount: z.number().min(0).default(0),
});

const OrderUpdateSchema = z.object({
  // Customer and shipping info
  customer_id: z.string().optional(),
  shipping_address: z.string().optional(),
  district: z.string().optional(),

  // Classification
  order_source: z.string().optional(),
  order_tag: z.string().optional(),
  customer_tag: z.string().optional(),

  // Status and payment
  order_status: z.string().optional(),
  payment_status: z.enum(["unpaid", "partial", "paid", "refunded"]).optional(),
  payment_method: z.string().optional(),

  // Notes (now handled by separate API)
  reference_no: z.string().optional(),

  // Note handling (temporary for backward compatibility)
  order_note: z.string().optional(),
  staff_note: z.string().optional(),
  packaging_note: z.string().optional(),
  customer_note: z.string().optional(),

  // Assignment
  assigned_to: z.string().optional(),

  // Courier
  courier: z.string().optional(),
  courier_inv_id: z.string().optional(),
  courier_status: z.string().optional(),

  // Money
  shipping_charge: z.number().min(0).optional(),
  discount_type: z.enum(["percentage", "amount", "none"]).optional(),
  discount_amount: z.number().min(0).optional(),
  advance_payment: z.number().min(0).optional(),
  courier_charge_to_me: z.number().min(0).optional(),

  // Items
  items: z.array(OrderItemUpdateSchema).optional(),

  // Update metadata
  update_reason: z.string().optional(),
});

// Utility functions
function getClientInfo(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const userAgent = request.headers.get("user-agent") || "unknown";

  return { ip, userAgent };
}

async function createAuditLog(
  userId: string,
  orderId: string,
  action: string,
  description: string,
  metadata: any,
  clientInfo: { ip: string; userAgent: string }
) {
  try {
    await ActivityLogModel.create({
      user_id: new mongoose.Types.ObjectId(userId),
      role: "admin", // You might want to get this from session
      action_type: "update",
      entity_type: "Order",
      entity_id: orderId,
      description,
      ip_address: clientInfo.ip,
      user_agent: clientInfo.userAgent,
      device_info: {
        type: "unknown", // You could parse user agent for this
      },
      status: "success",
      metadata,
    });
  } catch (error) {
    console.error("Failed to create audit log:", error);
  }
}

async function validateStatusTransition(
  currentStatus: string,
  newStatus: string
): Promise<boolean> {
  const allowedTransitions = STATUS_TRANSITIONS[currentStatus.toLowerCase()];
  if (!allowedTransitions) {
    return false;
  }
  return allowedTransitions.includes(newStatus.toLowerCase());
}

// GET - Get single order details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const { id } = await params;

    // Fetch order with all populated relations
    const order = await OrderModel.findById(id)
      .populate({
        path: "customer",
        model: CustomerModel,
        select:
          "name phone alternative_phone email address district customer_tag total_order total_completed_order",
        populate: {
          path: "customer_tag",
          model: CustomerTagModel,
          select: "name _id",
        },
      })
      .populate({
        path: "order_source",
        model: OrderSourceModel,
        select: "name _id",
      })
      .populate({
        path: "order_tag",
        model: OrderTagModel,
        select: "name _id",
      })
      .populate({
        path: "customer_tag",
        model: CustomerTagModel,
        select: "name _id",
      })
      .lean();

    if (!order) {
      return NextResponse.json(
        { status: false, message: "Order not found" },
        { status: 404 }
      );
    }

    // Fetch order items with product variant details
    const orderItems = await OrderItemModel.find({ order_id: order._id })
      .populate({
        path: "product_variant_id",
        select: "product_id SKU regular_price special_price stock image_url",
        populate: {
          path: "product_id",
          model: ProductModel,
          select: "title images",
        },
      })
      .lean();

    // Fetch all active notes for this order
    const orderNotes = await OrderNoteModel.find({
      order_id: order._id,
      status: "active",
    })
      .populate("created_by", "name email")
      .populate("updated_by", "name email")
      .sort({ createdAt: -1 })
      .lean();

    // Group notes by type for easier access
    const notesByType = orderNotes.reduce((acc: any, note: any) => {
      if (!acc[note.note_type]) {
        acc[note.note_type] = [];
      }
      acc[note.note_type].push({
        id: note._id.toString(),
        content: note.content,
        createdAt: note.createdAt?.toISOString() || new Date().toISOString(),
        updatedAt: note.updatedAt?.toISOString() || new Date().toISOString(),
        addedBy: note.created_by?.name || "Unknown",
        note: note.content, // For backward compatibility
      });
      return acc;
    }, {});

    // Transform data to match OrderDetails interface
    const transformedOrder = {
      id: order._id.toString(),
      invoiceId: order.invoice_id || "",
      status: order.order_status || "pending",
      createdAt: order.createdAt?.toISOString() || new Date().toISOString(),
      updatedAt: order.updatedAt?.toISOString() || new Date().toISOString(),
      assignedTo: order.assigned_to ? order.assigned_to.toString() : "",
      referenceNo: order.reference_no || "",

      // Add top-level properties for order source, tag, and customer tag
      orderSource: order.order_source || null,
      orderTag: order.order_tag || null,
      customerTag: order.customer_tag || null,

      shippingAddress: {
        mobile: (order.customer as any)?.phone || "",
        alternativeNumber: (order.customer as any)?.alternative_phone || "",
        name: (order.customer as any)?.name || "",
        email: (order.customer as any)?.email || "",
        address:
          order.shipping_address || (order.customer as any)?.address || "",
        district: order.district || (order.customer as any)?.district || "",
        totalOrders: (order.customer as any)?.total_order || 0,
        completedDelivered: (order.customer as any)?.total_completed_order || 0,
        orderSource: (order.order_source as any)?.name || "",
        orderTag: (order.order_tag as any)?._id?.toString() || "",
        customerTag:
          (order.customer_tag as any)?._id?.toString() ||
          (order.customer as any)?.customer_tag?._id?.toString() ||
          "",
      },

      products: orderItems.map((item: any) => ({
        id: item._id.toString(),
        name: item.product_variant_id?.product_id?.title || "Unknown Product",
        image:
          item.product_variant_id?.product_id?.images?.[0] ||
          item.product_variant_id?.image_url?.[0] ||
          "",
        variant: item.product_variant_id?.SKU || "",
        unitPrice: item.unit_price || 0,
        quantity: item.quantity || 1,
        availableQuantity: item.product_variant_id?.stock || 0,
        discount: item.discount_amount || 0,
        subTotal: item.grand_total || 0,
        followUpDate: "",
        followUpNote: "",
      })),

      orderSummary: {
        subTotal: order.subtotal || 0,
        discountAmount: order.discount_amount || 0,
        discountType:
          order.discount_type === "percentage"
            ? "percent"
            : order.discount_type === "amount"
            ? "tk"
            : "tk",
        afterDiscount: (order.subtotal || 0) - (order.discount_amount || 0),
        shippingCharge: order.shipping_charge || 0,
        grandTotal: order.grand_total || 0,
        paidAmount: order.paid_amount || 0,
        dueAmount: order.due_amount || 0,
        courierChargedToMe: order.courier_charge_to_me || 0,
        couponApply: order.coupon_amount || 0,
        paymentMethod: "Cash on Delivery",
        orderNote: notesByType.order_note?.[0]?.content || "",
        deliveryNote: notesByType.staff_note?.[0]?.content || "",
        packingNote: notesByType.packaging_note?.[0]?.content || "",
        salesNote: notesByType.customer_note?.[0]?.content || "",
      },

      // Mock data for now
      courierSuccessRates: {
        pathao: { total: 0, success: 0, failed: 0, percentage: 0 },
        steadfast: { total: 0, success: 0, failed: 0, percentage: 0 },
        redx: { total: 0, success: 0, failed: 0, percentage: 0 },
        paperfly: { total: 0, success: 0, failed: 0, percentage: 0 },
        bizmation: { total: 0, success: 0, failed: 0, percentage: 0 },
        total: { total: 0, success: 0, failed: 0, percentage: 0 },
      },

      staffNotes: notesByType.staff_note || [],
      customerNotes: notesByType.customer_note || [],

      // All notes grouped by type for component access
      notes: {
        orderNotes: notesByType.order_note || [],
        staffNotes: notesByType.staff_note || [],
        packingNotes: notesByType.packaging_note || [],
        customerNotes: notesByType.customer_note || [],
        returnNotes: notesByType.return_note || [],
        paymentNotes: notesByType.payment_note || [],
        courierNotes: notesByType.courier_note || [],
        statusNotes: notesByType.status_note || [],
        systemNotes: notesByType.system_note || [],
        adminNotes: notesByType.admin_note || [],
        followUpNotes: notesByType.follow_up_note || [],
        complaintNotes: notesByType.complaint_note || [],
        deliveryNotes: notesByType.delivery_note || [],
        specialNotes: notesByType.special_note || [],
      },

      payments: [],
      statusTracking: [],
    };

    return NextResponse.json({
      status: true,
      message: "Order details retrieved successfully",
      data: transformedOrder,
    });
  } catch (error) {
    console.error("Error fetching order details:", error);
    return NextResponse.json(
      { status: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await mongoose.startSession();

  try {
    // Authentication check
    const authSession = await getServerAuthSession();
    if (!authSession?.user?.id) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // Parse and validate request body
    const body = await request.json();

    // Basic request validation
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { status: false, message: "Invalid request body" },
        { status: 400 }
      );
    }
    console.log("body:", body);
    const validationResult = OrderUpdateSchema.safeParse(body);
    console.log("Validation Result:", validationResult);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          status: false,
          message: "Validation error",
          errors: validationResult.error.issues,
        },
        { status: 400 }
      );
    }

    const updateData = validationResult.data;
    const { id: orderId } = await params;
    const clientInfo = getClientInfo(request);

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json(
        { status: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    // Simple idempotency check - if no actual changes are requested, return success
    if (
      Object.keys(updateData).length === 0 ||
      (Object.keys(updateData).length === 1 && updateData.update_reason)
    ) {
      return NextResponse.json({
        status: true,
        message: "No changes requested",
        data: null,
        changes: {},
      });
    }

    await connectToDatabase();
    await session.startTransaction();

    // Fetch current order with session for consistency
    const currentOrder = await OrderModel.findById(orderId).session(session);
    if (!currentOrder) {
      await session.abortTransaction();
      return NextResponse.json(
        { status: false, message: "Order not found" },
        { status: 404 }
      );
    }

    // Check permissions (you might want to add role-based checks here)
    const userId = authSession.user.id;

    // Business logic validations

    // 1. Validate status transition if status is being updated
    if (
      updateData.order_status &&
      updateData.order_status !== currentOrder.order_status
    ) {
      const isValidTransition = await validateStatusTransition(
        currentOrder.order_status,
        updateData.order_status
      );

      if (!isValidTransition) {
        await session.abortTransaction();
        return NextResponse.json(
          {
            status: false,
            message: `Invalid status transition from '${currentOrder.order_status}' to '${updateData.order_status}'`,
            allowedStatuses:
              STATUS_TRANSITIONS[currentOrder.order_status.toLowerCase()] || [],
          },
          { status: 400 }
        );
      }
    }

    // 2. Validate payment logic
    if (updateData.payment_status) {
      // Don't allow marking as paid if due amount is significant
      if (
        updateData.payment_status === "paid" &&
        (currentOrder.due_amount || 0) > 1
      ) {
        await session.abortTransaction();
        return NextResponse.json(
          {
            status: false,
            message: `Cannot mark order as paid with outstanding due amount: ৳${currentOrder.due_amount}`,
          },
          { status: 400 }
        );
      }

      // Don't allow refunded status for unpaid orders
      if (
        updateData.payment_status === "refunded" &&
        currentOrder.payment_status === "unpaid"
      ) {
        await session.abortTransaction();
        return NextResponse.json(
          {
            status: false,
            message: "Cannot refund an unpaid order",
          },
          { status: 400 }
        );
      }
    }

    // 3. Validate monetary values
    if (updateData.shipping_charge !== undefined) {
      if (
        updateData.shipping_charge < 0 ||
        updateData.shipping_charge > 1000000
      ) {
        await session.abortTransaction();
        return NextResponse.json(
          { status: false, message: "Invalid shipping charge amount" },
          { status: 400 }
        );
      }
    }

    if (updateData.discount_amount !== undefined) {
      if (
        updateData.discount_amount < 0 ||
        updateData.discount_amount > 1000000
      ) {
        await session.abortTransaction();
        return NextResponse.json(
          { status: false, message: "Invalid discount amount" },
          { status: 400 }
        );
      }
    }

    if (updateData.advance_payment !== undefined) {
      if (
        updateData.advance_payment < 0 ||
        updateData.advance_payment > 1000000
      ) {
        await session.abortTransaction();
        return NextResponse.json(
          { status: false, message: "Invalid advance payment amount" },
          { status: 400 }
        );
      }
    }

    if (updateData.courier_charge_to_me !== undefined) {
      if (
        updateData.courier_charge_to_me < 0 ||
        updateData.courier_charge_to_me > 1000000
      ) {
        await session.abortTransaction();
        return NextResponse.json(
          { status: false, message: "Invalid courier charge amount" },
          { status: 400 }
        );
      }
    }

    // 4. Validate ObjectId references if provided
    if (
      updateData.customer_id &&
      !mongoose.Types.ObjectId.isValid(updateData.customer_id)
    ) {
      await session.abortTransaction();
      return NextResponse.json(
        { status: false, message: "Invalid customer ID format" },
        { status: 400 }
      );
    }

    if (
      updateData.order_source &&
      !mongoose.Types.ObjectId.isValid(updateData.order_source)
    ) {
      await session.abortTransaction();
      return NextResponse.json(
        { status: false, message: "Invalid order source ID format" },
        { status: 400 }
      );
    }

    if (
      updateData.order_tag &&
      !mongoose.Types.ObjectId.isValid(updateData.order_tag)
    ) {
      await session.abortTransaction();
      return NextResponse.json(
        { status: false, message: "Invalid order tag ID format" },
        { status: 400 }
      );
    }

    if (
      updateData.customer_tag &&
      !mongoose.Types.ObjectId.isValid(updateData.customer_tag)
    ) {
      await session.abortTransaction();
      return NextResponse.json(
        { status: false, message: "Invalid customer tag ID format" },
        { status: 400 }
      );
    }

    if (
      updateData.assigned_to &&
      !mongoose.Types.ObjectId.isValid(updateData.assigned_to)
    ) {
      await session.abortTransaction();
      return NextResponse.json(
        { status: false, message: "Invalid assigned user ID format" },
        { status: 400 }
      );
    }

    if (
      updateData.payment_method &&
      !mongoose.Types.ObjectId.isValid(updateData.payment_method)
    ) {
      await session.abortTransaction();
      return NextResponse.json(
        { status: false, message: "Invalid payment method ID format" },
        { status: 400 }
      );
    }

    // Prepare update data
    const orderUpdates: any = {};
    const auditChanges: any = {};

    // Track changes for audit log
    const trackChange = (field: string, newValue: any, oldValue: any) => {
      if (newValue !== undefined && newValue !== oldValue) {
        orderUpdates[field] = newValue;
        auditChanges[field] = { from: oldValue, to: newValue };
      }
    };

    // Process updates
    trackChange(
      "shipping_address",
      updateData.shipping_address,
      currentOrder.shipping_address
    );
    trackChange("district", updateData.district, currentOrder.district);
    trackChange(
      "order_status",
      updateData.order_status,
      currentOrder.order_status
    );
    trackChange(
      "payment_status",
      updateData.payment_status,
      currentOrder.payment_status
    );
    // Notes are now handled through the OrderNote schema instead of direct order fields
    // We'll process note creation after the main order update
    trackChange(
      "reference_no",
      updateData.reference_no,
      currentOrder.reference_no
    );
    trackChange(
      "shipping_charge",
      updateData.shipping_charge,
      currentOrder.shipping_charge
    );
    trackChange(
      "discount_type",
      updateData.discount_type,
      currentOrder.discount_type
    );
    trackChange(
      "discount_amount",
      updateData.discount_amount,
      currentOrder.discount_amount
    );
    trackChange(
      "advance_payment",
      updateData.advance_payment,
      currentOrder.advance_payment
    );
    trackChange(
      "courier_charge_to_me",
      updateData.courier_charge_to_me,
      currentOrder.courier_charge_to_me
    );
    trackChange("courier", updateData.courier, currentOrder.courier);
    trackChange(
      "courier_inv_id",
      updateData.courier_inv_id,
      currentOrder.courier_inv_id
    );
    trackChange(
      "courier_status",
      updateData.courier_status,
      currentOrder.courier_status
    );

    // Handle ObjectId references
    if (updateData.order_source) {
      if (mongoose.Types.ObjectId.isValid(updateData.order_source)) {
        trackChange(
          "order_source",
          new mongoose.Types.ObjectId(updateData.order_source),
          currentOrder.order_source
        );
      }
    }

    if (updateData.order_tag) {
      if (mongoose.Types.ObjectId.isValid(updateData.order_tag)) {
        trackChange(
          "order_tag",
          new mongoose.Types.ObjectId(updateData.order_tag),
          currentOrder.order_tag
        );
      }
    }

    if (updateData.customer_tag) {
      if (mongoose.Types.ObjectId.isValid(updateData.customer_tag)) {
        trackChange(
          "customer_tag",
          new mongoose.Types.ObjectId(updateData.customer_tag),
          currentOrder.customer_tag
        );
      }
    }

    if (updateData.assigned_to) {
      if (mongoose.Types.ObjectId.isValid(updateData.assigned_to)) {
        trackChange(
          "assigned_to",
          new mongoose.Types.ObjectId(updateData.assigned_to),
          currentOrder.assigned_to
        );
        orderUpdates.assigned_at = new Date();
        orderUpdates.assign_by = new mongoose.Types.ObjectId(userId);
      }
    }

    if (updateData.payment_method) {
      if (mongoose.Types.ObjectId.isValid(updateData.payment_method)) {
        trackChange(
          "payment_method",
          new mongoose.Types.ObjectId(updateData.payment_method),
          currentOrder.payment_method
        );
      }
    }

    // Handle status-specific business logic
    if (updateData.order_status) {
      const now = new Date();
      const newStatus = updateData.order_status.toLowerCase();

      switch (newStatus) {
        case "delivered":
          orderUpdates.delivered_at = now;
          // Business Rule 3: If order is in courier and status becomes delivered, auto-complete
          if (currentOrder.order_status.toLowerCase() === "in_courier") {
            orderUpdates.order_status = "completed";
            orderUpdates.completed_at = now;
            auditChanges.order_status = {
              from: currentOrder.order_status,
              to: "completed (auto-completed from in_courier + delivered)",
            };
          }
          break;

        case "completed":
          orderUpdates.completed_at = now;
          if (!currentOrder.delivered_at) {
            orderUpdates.delivered_at = now;
          }

          // Business Rule 1: If order is completed, due amount will be paid automatically
          if ((currentOrder.due_amount || 0) > 0) {
            const paymentAmount = currentOrder.due_amount || 0;
            orderUpdates.paid_amount =
              (currentOrder.paid_amount || 0) + paymentAmount;
            orderUpdates.due_amount = 0;
            orderUpdates.payment_status = "paid";

            auditChanges.auto_payment = {
              from: `Due: ৳${currentOrder.due_amount}`,
              to: `Auto-paid ৳${paymentAmount}, Status: paid`,
            };
          }
          break;

        case "cancelled":
          orderUpdates.cancelled_at = now;

          // Restore product stock for cancelled orders
          const cancelledItems = await OrderItemModel.find({
            order_id: orderId,
          }).session(session);
          for (const item of cancelledItems) {
            await ProductVariantModel.findByIdAndUpdate(
              item.product_variant_id,
              { $inc: { stock: item.quantity } },
              { session }
            );
          }

          auditChanges.stock_restored = {
            from: "Stock held for order",
            to: `Stock restored for ${cancelledItems.length} items`,
          };
          break;

        case "pending_return":
          // Business Rule 2: Pending return doesn't update stock immediately
          // Stock will only be updated when status changes to "returned"
          auditChanges.stock_policy = {
            from: "Normal stock management",
            to: "Stock on hold (pending return - will restore on return confirmation)",
          };
          break;

        case "returned":
          // Restore stock when return is confirmed
          const returnedItems = await OrderItemModel.find({
            order_id: orderId,
          }).session(session);
          for (const item of returnedItems) {
            await ProductVariantModel.findByIdAndUpdate(
              item.product_variant_id,
              { $inc: { stock: item.quantity } },
              { session }
            );
          }

          auditChanges.stock_restored = {
            from: "Stock on hold (pending return)",
            to: `Stock restored for ${returnedItems.length} returned items`,
          };
          break;
      }
    }

    // Handle courier status changes (Business Rule 3 extension)
    if (
      updateData.courier_status &&
      updateData.courier_status.toLowerCase() === "delivered"
    ) {
      // If courier status becomes delivered and order is in_courier, auto-complete
      if (currentOrder.order_status.toLowerCase() === "in_courier") {
        orderUpdates.order_status = "completed";
        orderUpdates.completed_at = new Date();
        orderUpdates.delivered_at = orderUpdates.delivered_at || new Date();

        // Auto-pay due amount for completed orders
        if ((currentOrder.due_amount || 0) > 0) {
          const paymentAmount = currentOrder.due_amount || 0;
          orderUpdates.paid_amount =
            (currentOrder.paid_amount || 0) + paymentAmount;
          orderUpdates.due_amount = 0;
          orderUpdates.payment_status = "paid";

          auditChanges.courier_auto_completion = {
            from: `in_courier + courier delivered`,
            to: `auto-completed and paid ৳${paymentAmount}`,
          };
        } else {
          auditChanges.courier_auto_completion = {
            from: `in_courier + courier delivered`,
            to: `auto-completed (no due payment)`,
          };
        }
      }
    }

    // Handle order items updates
    let itemsUpdated = false;
    let newSubtotal = currentOrder.subtotal;

    if (updateData.items && updateData.items.length > 0) {
      // Check if order status allows item updates
      const restrictedStatuses = ["completed", "delivered", "returned"];
      if (
        restrictedStatuses.includes(currentOrder.order_status.toLowerCase())
      ) {
        await session.abortTransaction();
        return NextResponse.json(
          {
            status: false,
            message: `Cannot update items for orders with status '${currentOrder.order_status}'`,
          },
          { status: 400 }
        );
      }

      // Get current items count for audit
      const currentItemsCount = await OrderItemModel.countDocuments({
        order_id: orderId,
      }).session(session);

      // Validate all product variants exist and have sufficient stock
      const variantChecks = [];
      for (const item of updateData.items) {
        if (!mongoose.Types.ObjectId.isValid(item.product_variant_id)) {
          await session.abortTransaction();
          return NextResponse.json(
            {
              status: false,
              message: `Invalid product variant ID: ${item.product_variant_id}`,
            },
            { status: 400 }
          );
        }

        variantChecks.push(
          ProductVariantModel.findById(item.product_variant_id)
            .select("SKU stock regular_price")
            .session(session)
        );
      }

      const variants = await Promise.all(variantChecks);

      // Check if all variants exist and validate stock
      for (let i = 0; i < updateData.items.length; i++) {
        const item = updateData.items[i];
        const variant = variants[i];

        if (!variant) {
          await session.abortTransaction();
          return NextResponse.json(
            {
              status: false,
              message: `Product variant not found: ${item.product_variant_id}`,
            },
            { status: 400 }
          );
        }

        if (variant.stock < item.quantity) {
          await session.abortTransaction();
          return NextResponse.json(
            {
              status: false,
              message: `Insufficient stock for variant ${variant.SKU}. Available: ${variant.stock}, Requested: ${item.quantity}`,
            },
            { status: 400 }
          );
        }

        // Validate reasonable pricing (not more than 10x regular price)
        if (item.unit_price > variant.regular_price * 10) {
          await session.abortTransaction();
          return NextResponse.json(
            {
              status: false,
              message: `Unit price ${item.unit_price} seems unreasonable for variant ${variant.SKU} (regular price: ${variant.regular_price})`,
            },
            { status: 400 }
          );
        }
      }

      // Delete existing items and create new ones
      await OrderItemModel.deleteMany({ order_id: orderId }).session(session);

      newSubtotal = 0;
      const newOrderItems = [];

      for (const item of updateData.items) {
        const subtotal = item.unit_price * item.quantity;
        const discountAmount =
          item.discount_type === "percentage"
            ? Math.min((subtotal * (item.discount_amount || 0)) / 100, subtotal) // Cap at 100%
            : Math.min(item.discount_amount || 0, subtotal); // Cap at subtotal
        const grandTotal = Math.max(subtotal - discountAmount, 0); // Ensure non-negative

        newOrderItems.push({
          order_id: new mongoose.Types.ObjectId(orderId),
          product_variant_id: new mongoose.Types.ObjectId(
            item.product_variant_id
          ),
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: subtotal,
          discount_type: item.discount_type || "none",
          discount_amount: discountAmount,
          grand_total: grandTotal,
        });

        newSubtotal += grandTotal;
      }

      if (newOrderItems.length > 0) {
        await OrderItemModel.insertMany(newOrderItems, { session });
      }

      orderUpdates.subtotal = newSubtotal;
      itemsUpdated = true;
      auditChanges.items = {
        from: `${currentItemsCount} items`,
        to: `${updateData.items.length} items`,
      };
    }

    // Recalculate totals if needed
    if (
      itemsUpdated ||
      updateData.discount_amount !== undefined ||
      updateData.shipping_charge !== undefined
    ) {
      const finalSubtotal = itemsUpdated
        ? newSubtotal
        : currentOrder.subtotal || 0;
      const finalDiscountAmount =
        updateData.discount_amount ?? (currentOrder.discount_amount || 0);
      const finalShippingCharge =
        updateData.shipping_charge ?? (currentOrder.shipping_charge || 0);

      const grandTotal =
        finalSubtotal - finalDiscountAmount + finalShippingCharge;
      const dueAmount = grandTotal - (currentOrder.paid_amount || 0);

      orderUpdates.grand_total = Math.max(grandTotal, 0); // Ensure non-negative
      orderUpdates.due_amount = dueAmount;
    }

    // Update the order
    if (Object.keys(orderUpdates).length > 0) {
      await OrderModel.findByIdAndUpdate(
        orderId,
        { ...orderUpdates, updatedAt: new Date() },
        { session, new: true }
      );
    }

    // Create audit log
    if (Object.keys(auditChanges).length > 0) {
      const auditDescription = `Order updated: ${Object.keys(auditChanges).join(
        ", "
      )}`;
      await createAuditLog(
        userId,
        orderId,
        "update_order",
        auditDescription,
        {
          changes: auditChanges,
          update_reason: updateData.update_reason,
          client_info: clientInfo,
        },
        clientInfo
      );
    }

    // Create system note for significant changes
    if (
      updateData.order_status &&
      updateData.order_status !== currentOrder.order_status
    ) {
      await OrderNoteService.createStatusNote(
        orderId,
        `Status updated from '${currentOrder.order_status}' to '${
          updateData.order_status
        }'${
          updateData.update_reason
            ? `. Reason: ${updateData.update_reason}`
            : ""
        }`,
        userId
      );
    }

    // Handle note creation through OrderNote schema (backward compatibility)
    const noteCreationPromises = [];

    if (updateData.order_note && updateData.order_note.trim()) {
      noteCreationPromises.push(
        OrderNoteService.createOrderNote(
          orderId,
          updateData.order_note.trim(),
          userId
        )
      );
    }

    if (updateData.staff_note && updateData.staff_note.trim()) {
      noteCreationPromises.push(
        OrderNoteService.createStaffNote(
          orderId,
          updateData.staff_note.trim(),
          userId
        )
      );
    }

    if (updateData.packaging_note && updateData.packaging_note.trim()) {
      noteCreationPromises.push(
        OrderNoteService.createPackagingNote(
          orderId,
          updateData.packaging_note.trim(),
          userId
        )
      );
    }

    if (updateData.customer_note && updateData.customer_note.trim()) {
      noteCreationPromises.push(
        OrderNoteService.createCustomerNote(
          orderId,
          updateData.customer_note.trim(),
          userId
        )
      );
    }

    // Create all notes in parallel
    if (noteCreationPromises.length > 0) {
      try {
        await Promise.all(noteCreationPromises);
      } catch (noteError) {
        console.error("Error creating notes:", noteError);
        // Don't fail the entire operation for note creation errors
        // but log it for debugging
      }
    }

    await session.commitTransaction();

    // Fetch updated order with populated fields
    const updatedOrder = await OrderModel.findById(orderId)
      .populate("customer", "name phone email")
      .populate("order_source", "name")
      .populate("order_tag", "name")
      .populate("customer_tag", "name")
      .populate("assigned_to", "name email")
      .lean();

    return NextResponse.json({
      status: true,
      message: "Order updated successfully",
      data: updatedOrder,
      changes: auditChanges,
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Error updating order:", error);
    const { id: orderId } = await params;
    // Create failed audit log
    try {
      const authSession = await getServerAuthSession();
      if (authSession?.user?.id) {
        const clientInfo = getClientInfo(request);
        await createAuditLog(
          authSession.user.id,
          orderId,
          "update_order_failed",
          `Failed to update order: ${
            error instanceof Error ? error.message : "Unknown error"
          }`,
          { error: error instanceof Error ? error.message : "Unknown error" },
          clientInfo
        );
      }
    } catch (auditError) {
      console.error("Failed to create failure audit log:", auditError);
    }

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          status: false,
          message: "Validation error",
          errors: error.issues,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        status: false,
        message:
          error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  } finally {
    await session.endSession();
  }
}
