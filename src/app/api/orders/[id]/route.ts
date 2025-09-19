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

// GET - Get single order details
export async function GET(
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

    await connectToDatabase();
    const { id } = params;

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

    // Transform data to match OrderDetails interface
    const transformedOrder = {
      id: order._id.toString(),
      invoiceId: order.invoice_id || "",
      status: order.order_status || "pending",
      createdAt: order.createdAt?.toISOString() || new Date().toISOString(),
      updatedAt: order.updatedAt?.toISOString() || new Date().toISOString(),
      assignedTo: order.assigned_to ? order.assigned_to.toString() : "",
      referenceNo: order.reference_no || "",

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
        orderNote: order.order_note || "",
        deliveryNote: order.staff_note || "",
        packingNote: order.packaging_note || "",
        salesNote: order.customer_note || "",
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

      staffNotes: [],
      customerNotes: [],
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
