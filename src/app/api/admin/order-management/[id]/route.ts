import { connectToDatabase } from "@/database/db";
import {
  AdminModel,
  OrderItemModel,
  OrderModel,
  ProductModel,
} from "@/database/models";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { AttributeModel } from "@/features/admin/attributes/schema/attribute.schema";
import { AttributeItemModel } from "@/features/admin/attributes/schema/attributeItem.schema";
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
import { NextRequest } from "next/server";
import {
  fetchFraudCheckServer,
  type FraudCheckResult,
} from "@/lib/fraud-check/serverFetchFraudCheck";

// GET - Get single order details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const currentUser = token.user as any;

    // Check user permission - First layer of permission check
    const permissionCheck = await checkUserPermission(
      currentUser._id,
      PERMISSIONS.ORDER.ALL,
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
      .populate({
        path: "parent_order_id",
        model: OrderModel,
        select: "_id invoice_id",
        options: { strictPopulate: false },
      })
      .populate({
        path: "courier_unlink_history.unlinked_by",
        model: AdminModel,
        select: "name email",
        options: { strictPopulate: false },
      })
      .lean();

    console.log("Fetched order:", order);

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
          "This order is not assigned to anyone. You need ORDER_ALL permission to view unassigned orders.",
        );
      }

      if (assignedToId !== currentUserId) {
        throw new AuthorizationError(
          "You do not have permission to view this order. You can only view orders assigned to you.",
        );
      }
      console.log("🔒 Permission Check: User can only view assigned order");
    } else {
      console.log("✅ Permission Check: User can view any order");
    }

    // Fetch order items and order notes concurrently - order notes don't
    // depend on order items, so there's no reason to serialize them.
    const [orderItems, orderNotes] = await Promise.all([
      OrderItemModel.find({ order_id: order._id })
        .populate({
          path: "product_variant_id",
          select: "product_id SKU regular_price special_price stock image_url",
          populate: {
            path: "product_id",
            model: ProductModel,
            select: "title images",
          },
        })
        .lean(),
      OrderNoteModel.find({
        order_id: order._id,
        status: "active",
      })
        .populate("created_by", "name email")
        .populate("updated_by", "name email")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    // Fetch variant attributes for all order items
    const variantIds = orderItems
      .map((item: any) => item.product_variant_id?._id)
      .filter(Boolean);

    console.log("Fetching attributes for variant IDs:", variantIds);

    const variantAttributes = await VariantAttributeModel.find({
      variant_id: { $in: variantIds },
    })
      .populate({
        path: "attribute_id",
        model: AttributeModel,
        select: "attribute_name",
      })
      .populate({
        path: "attribute_item_id",
        model: AttributeItemModel,
        select: "item_name",
      })
      .lean();

    console.log(
      "Fetched variant attributes:",
      JSON.stringify(variantAttributes, null, 2),
    );

    // Group attributes by variant_id for easy lookup (flat structure)
    const attributesByVariant = variantAttributes.reduce(
      (acc: any, attr: any) => {
        const variantId = attr.variant_id.toString();
        if (!acc[variantId]) {
          acc[variantId] = [];
        }
        if (attr.attribute_id && attr.attribute_item_id) {
          acc[variantId].push({
            _id: attr._id?.toString() || "",
            attribute_name: attr.attribute_id.attribute_name || "",
            item_name: attr.attribute_item_id.item_name || "",
          });
        }
        return acc;
      },
      {},
    );

    console.log(
      "Grouped attributes by variant:",
      JSON.stringify(attributesByVariant, null, 2),
    );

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

    // Calculate courier success rates from the fetched data
    const calculateSuccessRate = (delivered: number, total: number) => {
      return total > 0 ? Math.round((delivered / total) * 100) : 0;
    };

    // Fetch the (external, potentially slow) courier fraud-check data and
    // the customer's order-count stats concurrently - they don't depend on
    // each other, so there's no reason to make one wait for the other.
    const customerPhone = (order.customer as any)?.phone;
    const customerId = (order.customer as any)?._id;

    const courierHistoryPromise: Promise<FraudCheckResult | null> = customerPhone
      ? fetchFraudCheckServer(customerPhone, currentUser._id.toString()).catch(
          (error) => {
            console.error("Error fetching fraud check data:", error);
            return null;
          },
        )
      : Promise.resolve(null);

    const customerCountsPromise: Promise<
      [number, number, number]
    > = (() => {
      if (!customerId) return Promise.resolve([0, 0, 0]);

      // Build a more robust matcher: include orders linked by customer _id
      // OR orders that carry the same phone at the top-level or in embedded customer
      const phone = customerPhone || (order.customer as any)?.phone || null;

      const baseOr: any[] = [{ customer: customerId }];
      if (phone) {
        baseOr.push({ phone });
        baseOr.push({ "customer.phone": phone });
      }

      return Promise.all([
        OrderModel.countDocuments({ $or: baseOr }),
        OrderModel.countDocuments({
          $or: baseOr,
          order_status: { $in: ["delivered", "completed"] },
        }),
        OrderModel.countDocuments({
          $or: baseOr,
          order_status: "cancelled",
        }),
      ]);
    })();

    const [courierHistory, [customerTotalOrders, customerCompletedOrders, customerCancelledOrders]] =
      await Promise.all([courierHistoryPromise, customerCountsPromise]);

    const courierSuccessRates = courierHistory
      ? {
          pathao: {
            total: courierHistory.apis.Pathao.total_parcels,
            success: courierHistory.apis.Pathao.total_delivered_parcels,
            failed: courierHistory.apis.Pathao.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.Pathao.total_delivered_parcels,
              courierHistory.apis.Pathao.total_parcels,
            ),
          },
          steadfast: {
            total: courierHistory.apis.Steadfast.total_parcels,
            success: courierHistory.apis.Steadfast.total_delivered_parcels,
            failed: courierHistory.apis.Steadfast.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.Steadfast.total_delivered_parcels,
              courierHistory.apis.Steadfast.total_parcels,
            ),
          },
          redx: {
            total: courierHistory.apis.RedX.total_parcels,
            success: courierHistory.apis.RedX.total_delivered_parcels,
            failed: courierHistory.apis.RedX.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.RedX.total_delivered_parcels,
              courierHistory.apis.RedX.total_parcels,
            ),
          },
          paperfly: {
            total: courierHistory.apis.Paperfly.total_parcels,
            success: courierHistory.apis.Paperfly.total_delivered_parcels,
            failed: courierHistory.apis.Paperfly.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.Paperfly.total_delivered_parcels,
              courierHistory.apis.Paperfly.total_parcels,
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
              courierHistory.total_parcels,
            ),
          },
          // All couriers combined - overall percentage
          all: {
            total: courierHistory.total_parcels,
            success: courierHistory.total_delivered,
            failed: courierHistory.total_cancel,
            percentage: calculateSuccessRate(
              courierHistory.total_delivered,
              courierHistory.total_parcels,
            ),
          },
          // Customer order history statistics
          customer: {
            total: customerTotalOrders,
            success: customerCompletedOrders,
            failed: customerCancelledOrders,
            percentage: calculateSuccessRate(
              customerCompletedOrders,
              customerTotalOrders,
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
              customerTotalOrders,
            ),
          },
        };

    // Mongoose's lean type still describes this as an ObjectId even though the
    // query above populates parent_order_id with {_id, invoice_id}.
    const populatedParentOrder =
      order.parent_order_id &&
      typeof order.parent_order_id === "object" &&
      "invoice_id" in order.parent_order_id
        ? (order.parent_order_id as unknown as {
            _id?: { toString(): string } | string;
            invoice_id?: string;
          })
        : null;
    const parentOrderId = populatedParentOrder?._id
      ? populatedParentOrder._id.toString()
      : order.parent_order_id?.toString() || null;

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
      pathao_consignment_id: order.pathao_consignment_id || null,
      pathao_status: order.pathao_status || null,
      pathao_delivery_fee: order.pathao_delivery_fee ?? null,
      pathao_sent_at: order.pathao_sent_at || null,
      pathao_location: order.pathao_location
        ? {
            city_id: order.pathao_location.city_id,
            city_name: order.pathao_location.city_name || "",
            zone_id: order.pathao_location.zone_id,
            zone_name: order.pathao_location.zone_name || "",
            area_id: order.pathao_location.area_id || null,
            area_name: order.pathao_location.area_name || "",
            environment: order.pathao_location.environment || "live",
          }
        : null,

      // Courier unlink audit trail (newest first for display)
      courier_unlinked: order.courier_unlinked || false,
      courier_unlinked_at: order.courier_unlinked_at || null,
      courier_unlink_history: [...(order.courier_unlink_history || [])]
        .sort(
          (a, b) =>
            new Date(b.unlinked_at).getTime() -
            new Date(a.unlinked_at).getTime(),
        )
        .map((entry) => {
          const unlinkedBy = entry.unlinked_by as any;
          return {
            id: (entry as any)._id?.toString() || "",
            unlinked_at: new Date(entry.unlinked_at).toISOString(),
            unlinked_by: unlinkedBy?.name || unlinkedBy?.email || null,
            previous_status: entry.previous_status,
            new_status: entry.new_status,
            previous_courier: entry.previous_courier || null,
            previous_courier_inv_id: entry.previous_courier_inv_id || null,
            previous_consignment_id: entry.previous_consignment_id || null,
            previous_tracking_code: entry.previous_tracking_code || null,
            reason: entry.reason || null,
          };
        }),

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

      // Cross-sell tracking
      has_additional_products: order.has_additional_products || false,
      sale_type: order.sale_type || "normal",
      additional_products_amount: order.additional_products_amount || 0,

      // Bump order tracking
      is_bump_order: order.is_bump_order || false,
      parent_order_id: parentOrderId,
      parent_order: populatedParentOrder
        ? {
            _id: parentOrderId || "",
            invoice_id: populatedParentOrder.invoice_id || "",
          }
        : null,

      shippingAddress: {
        mobile:
          (order.customer as any)?.phone || order.customer_snapshot?.phone || "",
        alternativeNumber: (order.customer as any)?.alternative_phone || "",
        name:
          (order.customer as any)?.name || order.customer_snapshot?.name || "Guest customer",
        email:
          (order.customer as any)?.email || order.customer_snapshot?.email || "",
        dateOfBirth:
          (order.customer as any)?.date_of_birth
            ? new Date((order.customer as any).date_of_birth)
                .toISOString()
                .split("T")[0]
            : "",
        // Woo orders often import with a blank shipping_address because Woo
        // sends an empty shipping block when only billing was filled.
        address:
          order.shipping_address ||
          (order.customer_snapshot as any)?.shipping_address?.address_1 ||
          (order.customer_snapshot as any)?.billing_address?.address_1 ||
          (order.customer as any)?.address ||
          "",
        district: order.district || (order.customer as any)?.district || "",
        thana: order.thana || "",
        // Prefer freshly computed count from orders table (customerTotalOrders)
        totalOrders:
          typeof customerTotalOrders === "number" && customerTotalOrders >= 0
            ? customerTotalOrders
            : (order.customer as any)?.total_order || 0,
        // Prefer freshly computed completed/delivered count when available
        completedDelivered:
          typeof customerCompletedOrders === "number" &&
          customerCompletedOrders >= 0
            ? customerCompletedOrders
            : (order.customer as any)?.total_completed_order || 0,
        customerId: customerId ? customerId.toString() : null,
        orderSource: (order.order_source as any)?.name || "",
        orderTag: (order.order_tag as any)?._id?.toString() || "",
        customerTag:
          (order.customer_tag as any)?._id?.toString() ||
          (order.customer as any)?.customer_tag?._id?.toString() ||
          "",
      },

      products: orderItems.map((item: any) => {
        const variantId = item.product_variant_id?._id?.toString();
        const attributes = variantId
          ? attributesByVariant[variantId] || []
          : [];

        console.log(
          `Product ${item._id} - Variant ID: ${variantId}, Attributes:`,
          attributes,
        );

        return {
          id: item._id.toString(),
          name:
            item.product_variant_id?.product_id?.title ||
            item.product_title_snapshot ||
            "Unknown Product",
          image:
            item.product_variant_id?.product_id?.images?.[0] ||
            item.product_variant_id?.image_url?.[0] ||
            item.image_snapshot ||
            "",
          variant:
            item.product_variant_id?.SKU ||
            item.sku_snapshot ||
            item.variant_title_snapshot ||
            "",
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
          // Include attributes
          attributes: attributes,
          // 🎁 Marks a line whose price was zeroed by a Spin & Win reward,
          // so the agent knows it wasn't a manual price edit.
          isSpinRewardItem: item.is_spin_reward_item || false,
          spinRewardDiscount: item.spin_reward_discount || 0,
          spinRewardFreeQuantity: item.spin_reward_free_quantity || 0,
        };
      }),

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

      // 🎁 Spin & Win reward consumed by this order (null when none).
      has_spin_reward: order.has_spin_reward || false,
      spin_reward: order.spin_reward?.reward_code
        ? {
            customer_reward_id:
              order.spin_reward.customer_reward_id?.toString() || "",
            reward_code: order.spin_reward.reward_code,
            campaign_id: order.spin_reward.campaign_id?.toString() || "",
            campaign_name: order.spin_reward.campaign_name || "",
            reward_type: order.spin_reward.reward_type,
            reward_label: order.spin_reward.reward_label || "",
            discount_amount: order.spin_reward.discount_amount || 0,
            free_delivery: order.spin_reward.free_delivery || false,
            original_subtotal: order.spin_reward.original_subtotal || 0,
            free_product_id:
              order.spin_reward.free_product_id?.toString() || null,
            free_product_title: order.spin_reward.free_product_title || "",
            free_product_quantity:
              order.spin_reward.free_product_quantity || 0,
          }
        : null,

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

    console.log(
      "Final products in transformedOrder:",
      JSON.stringify(transformedOrder.products, null, 2),
    );

    // Debug: Log bump order data being returned
    console.log("📤 Order details API returning:", {
      id: transformedOrder.id,
      invoiceId: transformedOrder.invoiceId,
      is_bump_order: transformedOrder.is_bump_order,
      parent_order_id: transformedOrder.parent_order_id,
      parent_order_id_type: typeof transformedOrder.parent_order_id,
      parent_order: transformedOrder.parent_order,
    });

    // return NextResponse.json({
    //   status: true,
    //   message: "Order details retrieved successfully",
    //   data: transformedOrder,
    // });
    return createSuccessResponse(
      transformedOrder,
      200,
      "Order details retrieved successfully",
    );
  } catch (error) {
    console.error("Error fetching order details:", error);
    return handleApiError(error);
  }
}
