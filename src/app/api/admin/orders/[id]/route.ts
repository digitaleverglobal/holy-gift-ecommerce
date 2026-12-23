import { NextRequest, NextResponse } from "next/server";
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
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { z } from "zod";
import { ProductVariantModel } from "@/database/models";
import { OrderNoteModel } from "@/features/admin/orders/schema/noteSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import type { IOrderDetailsResponse } from "@/features/admin/order-details/types/api-types";
import { requestExternalOrderFulfillment } from "@/integrations/fulfillment/requestFulfillment";
import {
  PERMISSIONS,
  type PermissionCode,
} from "@/features/admin/permission/lib/constants";
import { permissionForStatusChange } from "@/features/admin/permission/lib/orderStatusPermission";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";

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

    // Safe mode check - return not found if active
    if (await isSafeModeActive()) {
      return NextResponse.json(
        { succcess: false, message: "Order not found" },
        { status: 404 }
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
      .populate({
        path: "last_updated_by",
        model: AdminModel,
        select: "name email role",
      })
      .lean();
    if (!order) {
      return NextResponse.json(
        { succcess: false, message: "Order not found" },
        { status: 404 }
      );
    }

    // Fetch order items with product variant details
    const orderItems = await OrderItemModel.find({ order_id: order._id })
      .populate({
        path: "product_variant_id",
        select: "product_id SKU regular_price special_price stock image_url",
        model: ProductVariantModel,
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

    // Transform data to match IOrderDetailsResponse interface
    const transformedOrder: IOrderDetailsResponse = {
      id: order._id.toString(),
      invoiceId: order.invoice_id || "",
      orderType: order.order_type || "",
      status: order.order_status || "pending",
      createdAt: order.createdAt?.toISOString() || new Date().toISOString(),
      updatedAt: order.updatedAt?.toISOString() || new Date().toISOString(),
      assignedTo: order.assigned_to ? order.assigned_to.toString() : "",
      referenceNo: order.reference_no || "",

      orderSource: (order.order_source as any)
        ? {
            _id: (order.order_source as any)._id?.toString() || "",
            name: (order.order_source as any).name || "",
          }
        : null,
      orderTag: (order.order_tag as any)
        ? {
            _id: (order.order_tag as any)._id?.toString() || "",
            name: (order.order_tag as any).name || "",
          }
        : null,
      customerTag: (order.customer_tag as any)
        ? {
            _id: (order.customer_tag as any)._id?.toString() || "",
            name: (order.customer_tag as any).name || "",
          }
        : (order.customer as any)?.customer_tag
        ? {
            _id: (order.customer as any).customer_tag._id?.toString() || "",
            name: (order.customer as any).customer_tag.name || "",
          }
        : null,
      shippingAddress: {
        mobile:
          (order.customer as any)?.phone || order.customer_snapshot?.phone || "",
        alternativeNumber: (order.customer as any)?.alternative_phone || "",
        name: (order.customer as any)?.name || order.customer_snapshot?.name || "",
        email:
          (order.customer as any)?.email || order.customer_snapshot?.email || "",
        address:
          order.shipping_address || (order.customer as any)?.address || "",
        district: order.district || (order.customer as any)?.district || "",
        totalOrders: (order.customer as any)?.total_order || 0,
        completedDelivered: (order.customer as any)?.total_completed_order || 0,
      },

      products: orderItems.map((item: any) => ({
        id: item._id.toString(),
        name:
          item.product_variant_id?.product_id?.title ||
          item.product_title_snapshot ||
          "Unknown Product",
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
        discountType: order.discount_type || "none",
        afterDiscount: (order.subtotal || 0) - (order.discount_amount || 0),
        shippingCharge: order.shipping_charge || 0,
        grandTotal: order.grand_total || 0,
        paidAmount: order.paid_amount || 0,
        dueAmount: order.due_amount || 0,
        courierChargedToMe: order.courier_charge_to_me || 0,
        couponApply: order.coupon_amount || 0,
        paymentMethod: "Cash on Delivery", // You might want to populate this
        orderNote: notesByType.order_note?.[0]?.content || "",
        deliveryNote: notesByType.staff_note?.[0]?.content || "",
        packingNote: notesByType.packaging_note?.[0]?.content || "",
        salesNote: notesByType.customer_note?.[0]?.content || "",
      },

      // Mock data for now - you can implement these features later
      courierSuccessRates: {
        pathao: { total: 0, success: 0, failed: 0, percentage: 0 },
        steadfast: { total: 0, success: 0, failed: 0, percentage: 0 },
        redx: { total: 0, success: 0, failed: 0, percentage: 0 },
        paperfly: { total: 0, success: 0, failed: 0, percentage: 0 },
        bizmation: { total: 0, success: 0, failed: 0, percentage: 0 },
        total: { total: 0, success: 0, failed: 0, percentage: 0 },
      },

      // Courier information
      courier: order.courier || null,
      courier_status: order.courier_status || null,
      steadfast_tracking_code: order.steadfast_tracking_code || null,
      steadfast_tracking_link: order.steadfast_tracking_link || null,
      courier_submitted_at: order.courier_submitted_at?.toISOString() || null,
      steadfast_consignment_id: order.steadfast_consignment_id || null,

      // Facebook Ad Tracking information
      facebookTracking: (order as any).facebook_tracking || null,

      // Cross-sell tracking
      has_additional_products: order.has_additional_products || false,
      sale_type: order.sale_type || "normal",
      additional_products_amount: order.additional_products_amount || 0,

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

// PATCH - Update order details
const updateOrderSchema = z.object({
  order_tag: z.string().optional(),
  customer_tag: z.string().optional(),
  order_source: z.string().optional(),
  order_status: z.string().optional(),
  reference_no: z.string().optional(),
  shipping_address: z.string().optional(),
  district: z.string().optional(),
  order_note: z.string().optional(),
  staff_note: z.string().optional(),
  packaging_note: z.string().optional(),
  customer_note: z.string().optional(),
  shipping_charge: z.number().optional(),
  discount_amount: z.number().optional(),
  courier_charge_to_me: z.number().optional(),
  coupon_amount: z.number().optional(),
  grand_total: z.number().optional(),
  due_amount: z.number().optional(),
  // Facebook Ad Tracking fields
  facebook_tracking: z
    .object({
      ad_account_id: z.string().optional(),
      campaign_id: z.string().optional(),
      adset_id: z.string().optional(),
      ad_id: z.string().optional(),
      click_id: z.string().optional(),
    })
    .optional()
    .nullable(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = updateOrderSchema.parse(body);

    const required: PermissionCode[] = [PERMISSIONS.ORDER.EDIT];
    if (validatedData.order_status) {
      required.push(
        PERMISSIONS.ORDER.SINGLE_UPDATE_STATUS,
        permissionForStatusChange(validatedData.order_status)
      );
    }
    const missing = await missingPermissions(required);
    if (missing.length > 0) {
      return NextResponse.json(
        { status: false, message: permissionDeniedMessage(missing) },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const { id } = params;

    // Check if order exists
    const existingOrder = await OrderModel.findById(id);
    if (!existingOrder) {
      return NextResponse.json(
        { status: false, message: "Order not found" },
        { status: 404 }
      );
    }

    // Validate tags if provided
    if (validatedData.order_tag) {
      const orderTagExists = await OrderTagModel.findById(
        validatedData.order_tag
      );
      if (!orderTagExists) {
        return NextResponse.json(
          { status: false, message: "Order tag not found" },
          { status: 400 }
        );
      }
    }

    if (validatedData.customer_tag) {
      const customerTagExists = await CustomerTagModel.findById(
        validatedData.customer_tag
      );
      if (!customerTagExists) {
        return NextResponse.json(
          { status: false, message: "Customer tag not found" },
          { status: 400 }
        );
      }
    }

    if (validatedData.order_source) {
      const orderSourceExists = await OrderSourceModel.findById(
        validatedData.order_source
      );
      if (!orderSourceExists) {
        return NextResponse.json(
          { status: false, message: "Order source not found" },
          { status: 400 }
        );
      }
    }

    // Calculate totals if discount or shipping changed
    let updateData: any = { ...validatedData };
    if (
      validatedData.discount_amount !== undefined ||
      validatedData.shipping_charge !== undefined
    ) {
      const subtotal = existingOrder.subtotal;
      const discountAmount =
        validatedData.discount_amount ?? existingOrder.discount_amount;
      const shippingCharge =
        validatedData.shipping_charge ?? existingOrder.shipping_charge;

      updateData.grand_total =
        subtotal - (discountAmount ?? 0) + (shippingCharge ?? 0);
      updateData.due_amount =
        updateData.grand_total - (existingOrder.paid_amount || 0);
    }

    // Track who updated the order
    updateData.last_updated_by = session.user._id;
    updateData.last_updated_at = new Date();

    // Handle Facebook tracking updates
    if (validatedData.facebook_tracking !== undefined) {
      if (validatedData.facebook_tracking === null) {
        // Clear Facebook tracking
        updateData.facebook_tracking = undefined;
      } else {
        // Update Facebook tracking fields
        updateData.facebook_tracking = {
          ...(existingOrder.facebook_tracking as any || {}),
          ...validatedData.facebook_tracking,
          captured_at: (existingOrder.facebook_tracking as any)?.captured_at || new Date(),
        };
      }
    }

    // Stamp confirmed_at when the order moves into "confirmed" from another status
    if (
      validatedData.order_status?.toLowerCase() === "confirmed" &&
      existingOrder.order_status?.toLowerCase() !== "confirmed"
    ) {
      updateData.confirmed_at = new Date();
    }

    const updatedOrder = await OrderModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).lean();

    const fulfillmentStatuses = new Set(["delivered", "completed"]);
    const oldStatus = existingOrder.order_status.toLowerCase();
    const newStatus = validatedData.order_status?.toLowerCase();
    if (
      newStatus &&
      fulfillmentStatuses.has(newStatus) &&
      !fulfillmentStatuses.has(oldStatus)
    ) {
      await requestExternalOrderFulfillment({
        orderId: existingOrder._id,
        trigger: "manual_status_update",
      });
    }

    return NextResponse.json({
      status: true,
      message: "Order updated successfully",
      data: updatedOrder,
    });
  } catch (error) {
    console.error("Error updating order:", error);

    if (error instanceof z.ZodError) {
      const firstError = error.issues[0];
      return NextResponse.json(
        { status: false, message: firstError.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { status: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
