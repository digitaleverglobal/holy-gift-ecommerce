import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  OrderModel,
  OrderItemModel,
  CustomerModel,
  AdminModel,
  ProductModel,
} from "@/database/models";
import { OrderNoteModel } from "@/features/admin/orders/schema/noteSchema";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import { CustomerTagModel } from "@/features/admin/generalSettings/customerTag/schema/customerTagModel";
// import { PaymentGatewayModel } from "@/features/admin/payment-gateway/schema/paymentGatewayModel";
// import { DeliveryPartnerModel } from "@/features/admin/deliveryPartner/schema/deliveryPartnerSchema";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getToken } from "next-auth/jwt";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { env } from "@/config";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

// Types for fraud check result
interface FraudCheckResult {
  mobile_number: string;
  total_parcels: number;
  total_delivered: number;
  total_cancel: number;
  apis: {
    Pathao: {
      total_parcels: number;
      total_delivered_parcels: number;
      total_cancelled_parcels: number;
    };
    Steadfast: {
      total_parcels: number;
      total_delivered_parcels: number;
      total_cancelled_parcels: number;
    };
    RedX: {
      total_parcels: number;
      total_delivered_parcels: number;
      total_cancelled_parcels: number;
    };
    Paperfly: {
      total_parcels: number;
      total_delivered_parcels: number;
      total_cancelled_parcels: number;
    };
  };
}

// Fetch courier history from external API
const fetchCourierHistory = async (
  mobileNumber: string
): Promise<FraudCheckResult> => {
  try {
    await new Promise((resolve) => setTimeout(resolve, 15));

    const response = await fetch(`https://ci.aisheba.com/api/${mobileNumber}`);

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }

    const details = await response.json();

    const Summaries = details?.data?.Summaries || {};

    // Safely extract values with fallbacks
    const steadfast = Summaries.Steadfast || {};
    const redx = Summaries.RedX || {};
    const pathao = Summaries.Pathao || {};
    const paperfly = Summaries.Paperfly || {};

    // Calculate totals
    const totalParcels =
      (steadfast["Total Parcels"] || 0) +
      (redx["Total Parcels"] || 0) +
      (pathao["Total Delivery"] || 0) +
      (paperfly["Total Parcels"] || 0);

    const totalDelivered =
      (steadfast["Delivered Parcels"] || 0) +
      (redx["Delivered Parcels"] || 0) +
      (pathao["Successful Delivery"] || 0) +
      (paperfly["Delivered Parcels"] || 0);

    const totalCancel =
      (steadfast["Canceled Parcels"] || 0) +
      (redx["Canceled Parcels"] || 0) +
      (pathao["Canceled Delivery"] || 0) +
      (paperfly["Canceled Parcels"] || 0);

    return {
      mobile_number: mobileNumber,
      total_parcels: totalParcels,
      total_delivered: totalDelivered,
      total_cancel: totalCancel,
      apis: {
        Pathao: {
          total_parcels: pathao["Total Delivery"] || 0,
          total_delivered_parcels: pathao["Successful Delivery"] || 0,
          total_cancelled_parcels: pathao["Canceled Delivery"] || 0,
        },
        Steadfast: {
          total_parcels: steadfast["Total Parcels"] || 0,
          total_delivered_parcels: steadfast["Delivered Parcels"] || 0,
          total_cancelled_parcels: steadfast["Canceled Parcels"] || 0,
        },
        RedX: {
          total_parcels: redx["Total Parcels"] || 0,
          total_delivered_parcels: redx["Delivered Parcels"] || 0,
          total_cancelled_parcels: redx["Canceled Parcels"] || 0,
        },
        Paperfly: {
          total_parcels: paperfly["Total Parcels"] || 0,
          total_delivered_parcels: paperfly["Delivered Parcels"] || 0,
          total_cancelled_parcels: paperfly["Canceled Parcels"] || 0,
        },
      },
    };
  } catch (error) {
    console.error("Error fetching courier history:", error);

    // Return fallback data in case of error
    return {
      mobile_number: mobileNumber,
      total_parcels: 0,
      total_delivered: 0,
      total_cancel: 0,
      apis: {
        Pathao: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        Steadfast: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        RedX: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        Paperfly: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
      },
    };
  }
};

// GET - Get single COD change order details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();

    // Get current user session using getToken for API routes
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const currentUser = token.user as any;

    // Check user permission - First layer of permission check
    const permissionCheck = await checkUserPermission(
      currentUser._id,
      PERMISSIONS.ORDER.ALL
    );
    const { id } = await params;

    // Fetch order with all populated relations
    const order = await OrderModel.findById(id)
      .populate({
        path: "customer",
        model: CustomerModel,
        options: { strictPopulate: false },
      })
      .populate({
        path: "order_source",
        model: OrderSourceModel,
        options: { strictPopulate: false },
      })
      .populate({
        path: "order_tag",
        model: OrderTagModel,
        options: { strictPopulate: false },
      })
      .populate({
        path: "customer_tag",
        model: CustomerTagModel,
        options: { strictPopulate: false },
      })
      // .populate({
      //   path: "payment_method",
      //   model: PaymentGatewayModel,
      //   options: { strictPopulate: false },
      // })
      .populate({
        path: "created_by",
        model: AdminModel,
        options: { strictPopulate: false },
      })
      .populate({
        path: "return_processed_by",
        model: AdminModel,
        options: { strictPopulate: false },
      })
      .populate({
        path: "assigned_to",
        model: AdminModel,
        options: { strictPopulate: false },
      })
      .populate({
        path: "assign_by",
        model: AdminModel,
        options: { strictPopulate: false },
      })
      // .populate({
      //   path: "selected_delivery_option",
      //   model: DeliveryPartnerModel,
      //   options: { strictPopulate: false },
      // })
      .populate({
        path: "cod_change_approved_by",
        model: AdminModel,
        options: { strictPopulate: false },
      })
      .lean();

    if (!order) {
      throw new AuthorizationError("Order not found");
    }

    // 🔹 COD CHANGE VALIDATION
    // Ensure this order has cod_change flag set to true
    if (!order.cod_change) {
      throw new AuthorizationError("This order is not marked for COD change");
    }

    // 🔹 PERMISSION-BASED ACCESS CHECK (First Layer)
    // If user is not superadmin and doesn't have ORDER_ALL permission,
    // verify the order is assigned to them
    if (!permissionCheck.isSuperAdmin && !permissionCheck.hasPermission) {
      const assignedToId = (order.assigned_to as any)?._id || order.assigned_to;

      if (!assignedToId || assignedToId.toString() !== currentUser._id) {
        throw new AuthorizationError(
          "You don't have permission to view this order. This order is not assigned to you."
        );
      }

      console.log(
        `✅ Regular admin ${currentUser.name} accessing assigned COD change order ${id}`
      );
    } else {
      console.log(
        `✅ Super admin or authorized user accessing COD change order ${id}`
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
      const type = note.note_type || "order_note";
      if (!acc[type]) acc[type] = [];
      acc[type].push(note);
      return acc;
    }, {});

    // Fetch courier success rates from external API
    let courierHistory: FraudCheckResult | null = null;
    const customerPhone = (order.customer as any)?.phone;

    if (customerPhone) {
      try {
        courierHistory = await fetchCourierHistory(customerPhone);
      } catch (error) {
        console.error("Failed to fetch courier history:", error);
      }
    }

    // Calculate courier success rates from the fetched data
    const calculateSuccessRate = (delivered: number, total: number) => {
      return total > 0 ? Math.round((delivered / total) * 100) : 0;
    };

    // Get customer order statistics - calculate from Order table for accuracy
    const customerId = (order.customer as any)?._id;
    let customerTotalOrders = 0;
    let customerCompletedOrders = 0;
    let customerCancelledOrders = 0;

    if (customerId) {
      const customerOrders = await OrderModel.aggregate([
        {
          $match: {
            customer: customerId,
          },
        },
        {
          $group: {
            _id: null,
            total_orders: { $sum: 1 },
            completed_orders: {
              $sum: { $cond: [{ $eq: ["$order_status", "completed"] }, 1, 0] },
            },
            cancelled_orders: {
              $sum: { $cond: [{ $eq: ["$order_status", "cancelled"] }, 1, 0] },
            },
          },
        },
      ]);

      if (customerOrders.length > 0) {
        customerTotalOrders = customerOrders[0].total_orders;
        customerCompletedOrders = customerOrders[0].completed_orders;
        customerCancelledOrders = customerOrders[0].cancelled_orders;
      }
    }

    // Format response with COD change-specific data
    const response = {
      _id: order._id,
      invoice_id: order.invoice_id,
      order_status: order.order_status,
      payment_status: order.payment_status,
      payment_method: order.payment_method,

      // COD Change specific fields
      cod_change: order.cod_change,
      cod_changed_at: order.cod_changed_at,
      cod_change_approved: order.cod_change_approved || false,
      cod_change_approved_at: order.cod_change_approved_at,
      cod_change_approved_by: order.cod_change_approved_by,

      // Customer info
      customer: {
        _id: (order.customer as any)?._id,
        name: (order.customer as any)?.name,
        phone: (order.customer as any)?.phone,
        alternative_phone: (order.customer as any)?.alternative_phone,
        email: (order.customer as any)?.email,
        address: (order.customer as any)?.address,
        total_orders: customerTotalOrders,
        completed_orders: customerCompletedOrders,
        cancelled_orders: customerCancelledOrders,
      },

      // Shipping info
      shipping_address: order.shipping_address,
      district: order.district,
      thana: order.thana,
      delivery_location: order.delivery_location,

      // Courier info
      courier: order.courier,
      courier_status: order.courier_status,
      courier_inv_id: order.courier_inv_id,
      courier_submitted_at: order.courier_submitted_at,
      steadfast_tracking_code: order.steadfast_tracking_code,
      steadfast_consignment_id: order.steadfast_consignment_id,
      steadfast_status: order.steadfast_status,

      // Courier history/fraud check
      courier_history: courierHistory,

      // Order details
      order_source: order.order_source,
      order_tag: order.order_tag,
      customer_tag: order.customer_tag,
      order_type: order.order_type,

      // Financial info
      subtotal: order.subtotal,
      shipping_charge: order.shipping_charge,
      discount_amount: order.discount_amount,
      discount_type: order.discount_type,
      grand_total: order.grand_total,
      paid_amount: order.paid_amount,
      due_amount: order.due_amount,
      advance_payment: order.advance_payment,
      coupon_discount_amount: order.coupon_discount_amount,

      // Order items
      items: orderItems,

      // Notes
      notes: {
        order_notes: notesByType.order_note || [],
        staff_notes: notesByType.staff_note || [],
        packing_notes: notesByType.packing_note || [],
        customer_notes: notesByType.customer_note || [],
      },

      // Assignment
      assigned_to: order.assigned_to,
      assign_by: order.assign_by,
      created_by: order.created_by,

      // Timestamps
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      order_status_added_at: order.order_status_added_at,
      delivered_at: order.delivered_at,
      completed_at: order.completed_at,

      // Other fields
      is_printed: order.is_printed,
      is_duplicate: order.is_duplicate,
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}
