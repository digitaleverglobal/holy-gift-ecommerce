import { connectToDatabase } from "@/database/db";
import {
  AdminModel,
  OrderItemModel,
  OrderModel,
  ProductModel,
} from "@/database/models";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { CustomerTagModel } from "@/features/admin/generalSettings/customerTag/schema/customerTagModel";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import OrderNoteModel from "@/features/admin/orders/schema/noteSchema";
import { getToken } from "next-auth/jwt";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { env } from "@/config";
import {
  AuthenticationError,
  NotFoundError,
  AuthorizationError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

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

// GET - Get single order details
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
      throw new AuthenticationError("Unauthorized");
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
      .populate({
        path: "payment_method",
        model: PaymentGatewayModel,
        options: { strictPopulate: false },
      })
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
      .populate({
        path: "printed_by",
        model: AdminModel,
        select: "name email role",
        options: { strictPopulate: false },
      })
      .populate({
        path: "selected_delivery_option",
        model: DeliveryPartnerModel,
        options: { strictPopulate: false },
      })
      .lean();

    if (!order) {
      throw new NotFoundError("Order not found");
    }

    // 🔹 PERMISSION-BASED ACCESS CHECK (First Layer)
    // If user is not superadmin and doesn't have ORDER_ALL permission,
    // verify the order is assigned to them
    if (!permissionCheck.isSuperAdmin && !permissionCheck.hasPermission) {
      // Handle both populated (object with _id) and non-populated (ObjectId) assigned_to
      const assignedTo = order.assigned_to as any;
      const assignedToId = assignedTo?._id
        ? assignedTo._id.toString()
        : assignedTo?.toString();
      const currentUserId = currentUser._id.toString();

      if (!assignedToId) {
        throw new AuthorizationError(
          "This order is not assigned to anyone. You need ORDER_ALL permission to view unassigned orders."
        );
      }

      if (assignedToId !== currentUserId) {
        throw new AuthorizationError(
          "You do not have permission to view this order. You can only view orders assigned to you."
        );
      }
      console.log("🔒 Permission Check: User can only view assigned order");
    } else {
      console.log("✅ Permission Check: User can view any order");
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
        addedBy: note.created_by || "Unknown",
        note: note.content, // For backward compatibility
      });
      return acc;
    }, {});

    // Fetch courier success rates from external API
    let courierHistory: FraudCheckResult | null = null;
    const customerPhone = (order.customer as any)?.phone;

    if (customerPhone) {
      try {
        courierHistory = await fetchCourierHistory(customerPhone);
      } catch (error) {
        console.error("Error fetching courier history:", error);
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
      // Count total orders for this customer
      customerTotalOrders = await OrderModel.countDocuments({
        customer: customerId,
      });

      // Count completed/delivered orders for this customer
      customerCompletedOrders = await OrderModel.countDocuments({
        customer: customerId,
        order_status: { $in: ["delivered", "completed"] },
      });

      // Count cancelled orders for this customer
      customerCancelledOrders = await OrderModel.countDocuments({
        customer: customerId,
        order_status: "cancelled",
      });
    }

    const courierSuccessRates = courierHistory
      ? {
          pathao: {
            total: courierHistory.apis.Pathao.total_parcels,
            success: courierHistory.apis.Pathao.total_delivered_parcels,
            failed: courierHistory.apis.Pathao.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.Pathao.total_delivered_parcels,
              courierHistory.apis.Pathao.total_parcels
            ),
          },
          steadfast: {
            total: courierHistory.apis.Steadfast.total_parcels,
            success: courierHistory.apis.Steadfast.total_delivered_parcels,
            failed: courierHistory.apis.Steadfast.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.Steadfast.total_delivered_parcels,
              courierHistory.apis.Steadfast.total_parcels
            ),
          },
          redx: {
            total: courierHistory.apis.RedX.total_parcels,
            success: courierHistory.apis.RedX.total_delivered_parcels,
            failed: courierHistory.apis.RedX.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.RedX.total_delivered_parcels,
              courierHistory.apis.RedX.total_parcels
            ),
          },
          paperfly: {
            total: courierHistory.apis.Paperfly.total_parcels,
            success: courierHistory.apis.Paperfly.total_delivered_parcels,
            failed: courierHistory.apis.Paperfly.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.Paperfly.total_delivered_parcels,
              courierHistory.apis.Paperfly.total_parcels
            ),
          },
          bizmation: {
            total: 0,
            success: 0,
            failed: 0,
            percentage: 0,
          },
          total: {
            total: courierHistory.total_parcels,
            success: courierHistory.total_delivered,
            failed: courierHistory.total_cancel,
            percentage: calculateSuccessRate(
              courierHistory.total_delivered,
              courierHistory.total_parcels
            ),
          },
          // All couriers combined - overall percentage
          all: {
            total: courierHistory.total_parcels,
            success: courierHistory.total_delivered,
            failed: courierHistory.total_cancel,
            percentage: calculateSuccessRate(
              courierHistory.total_delivered,
              courierHistory.total_parcels
            ),
          },
          // Customer order history statistics
          customer: {
            total: customerTotalOrders,
            success: customerCompletedOrders,
            failed: customerCancelledOrders,
            percentage: calculateSuccessRate(
              customerCompletedOrders,
              customerTotalOrders
            ),
          },
        }
      : {
          pathao: { total: 0, success: 0, failed: 0, percentage: 0 },
          steadfast: { total: 0, success: 0, failed: 0, percentage: 0 },
          redx: { total: 0, success: 0, failed: 0, percentage: 0 },
          paperfly: { total: 0, success: 0, failed: 0, percentage: 0 },
          bizmation: { total: 0, success: 0, failed: 0, percentage: 0 },
          total: { total: 0, success: 0, failed: 0, percentage: 0 },
          // All couriers combined - fallback when no courier history
          all: { total: 0, success: 0, failed: 0, percentage: 0 },
          // Customer order history - fallback
          customer: {
            total: customerTotalOrders,
            success: customerCompletedOrders,
            failed: customerCancelledOrders,
            percentage: calculateSuccessRate(
              customerCompletedOrders,
              customerTotalOrders
            ),
          },
        };

    // Transform data to match OrderDetails interface
    const transformedOrder = {
      id: order._id.toString(),
      invoiceId: order.invoice_id || "",
      status: order.order_status || "pending",
      courier: order.courier || null,
      courier_status: order.courier_status || null,
      steadfast_tracking_code: order.steadfast_tracking_code || null,
      courier_submitted_at: order.courier_submitted_at || null,
      steadfast_consignment_id: order.steadfast_consignment_id || null,
      createdAt: order.createdAt?.toISOString() || new Date().toISOString(),
      updatedAt: order.updatedAt?.toISOString() || new Date().toISOString(),
      assignedTo: order.assigned_to ? order.assigned_to.toString() : "",
      referenceNo: order.reference_no || "",

      // Print tracking fields
      is_printed: order.is_printed || false,
      printed_at: order.printed_at?.toISOString() || null,
      printed_by: order.printed_by || null,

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
        thana: order.thana || "",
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
        // Include return-related fields
        returnQuantity: item.return_quantity || 0,
        returnStatus: item.return_status || "none",
        returnReason: item.return_reason || "",
        returnDate: item.return_date?.toISOString() || "",
      })),

      orderSummary: {
        subTotal: order.subtotal || 0,
        discountAmount: order.discount_amount || 0,
        discountType: order.discount_type,
        afterDiscount: (order.subtotal || 0) - (order.discount_amount || 0),
        shippingCharge: order.shipping_charge || 0,
        grandTotal: order.grand_total || 0,
        paidAmount: order.paid_amount || 0,
        dueAmount: order.due_amount || 0,
        courierChargedToMe: order.courier_charge_to_me || 0,
        couponDiscount: order.coupon_discount_amount || 0,
        paymentMethod: "Cash on Delivery",
      },

      // Real courier success rates from external API
      courierSuccessRates,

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

    // return NextResponse.json({
    //   status: true,
    //   message: "Order details retrieved successfully",
    //   data: transformedOrder,
    // });
    return createSuccessResponse(
      transformedOrder,
      200,
      "Order details retrieved successfully"
    );
  } catch (error) {
    console.error("Error fetching order details:", error);
    return handleApiError(error);
  }
}
