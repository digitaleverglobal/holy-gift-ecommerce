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
import { OrderPaymentModel } from "@/features/admin/orders/schema/orderPaymentSchema";
import { OrderNoteHelper } from "@/features/admin/orders/schema/noteSchema";
import { generateInvoiceId } from "@/lib/orders/invoiceId";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { z } from "zod";

import { uploadToSpaces } from "@/lib/uploadToCloud";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { formatPhoneNumber } from "@/features/admin/sms/utils/phoneNumberUtils";
import { bdPhoneVariants } from "@/lib/phone/bdPhoneVariants";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  hasPermission,
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
import { permissionsToCreateOrderWithStatus } from "@/features/admin/permission/lib/orderStatusPermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  listPrice,
  priceOrDiscountViolation,
} from "@/features/admin/orders/lib/priceDiscountRules";

/**
 * Amount already paid at order-creation time. When payment records are
 * submitted they are the source of truth (the client-side advancePayment is
 * only a mirror of their sum); otherwise fall back to the plain advance field.
 */
function getInitialPaidAmount(formData: {
  payments?: { amount: number }[];
  advancePayment?: number;
}): number {
  if (formData.payments && formData.payments.length > 0) {
    return formData.payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  }
  return formData.advancePayment || 0;
}

function getPaymentStatus(paid: number, grandTotal: number) {
  if (paid <= 0) return "unpaid" as const;
  return paid >= grandTotal ? ("paid" as const) : ("partial" as const);
}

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
  district: z.string().optional(),
  thana: z.string().optional(),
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
      }),
    )
    .min(1, "At least one product is required"),

  // Order Details
  orderStatus: z.string().min(1, "Order status is required"),
  orderNote: z.string().optional(),
  staffNote: z.string().optional(),
  packingNote: z.string().optional(),
  courierNote: z.string().max(500, "Courier note: maximum 500 characters").optional(),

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

  // Coupon fields
  couponCode: z.string().optional(),
  couponAmount: z.number().min(0).optional(),
  couponType: z.enum(["amount", "percentage"]).optional(),

  // Payments array
  payments: z
    .array(
      z.object({
        amount: z.number().min(0),
        payment_method: z.string().min(1),
        note: z.string().optional(),
      }),
    )
    .optional(),
});

// Transform form data to API schema format
async function transformFormDataToOrderData(
  formData: any,
  session: any,
  attachmentPath?: string,
) {
  // Normalize and validate Bangladeshi phone numbers
  const localMsisdn = formData.mobile.replace(/^\+88/, "");
  if (!/^(01[3-9]\d{8})$/.test(localMsisdn)) {
    return createSuccessResponse(
      null,
      StatusCodes.BAD_REQUEST,
      "Invalid Bangladeshi phone number.",
    );
  }
  const normalizedPhone = "+88" + localMsisdn;
  // Find or create customer
  // Match every stored form of the number (+880…, 880…, 01…); matching only
  // "+880…" created a duplicate customer for numbers stored as 01….
  let customer = await CustomerModel.findOne({
    phone: { $in: bdPhoneVariants(localMsisdn) },
  });
  const isNewCustomer = !customer;
  if (!customer) {
    // Validate required fields
    if (!formData.address || formData.address.trim() === "") {
      throw new BadRequestError("Address is required for customer creation");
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
      district:
        formData.district && formData.district.trim() !== ""
          ? formData.district.trim()
          : undefined,
      thana:
        formData.thana && formData.thana.trim() !== ""
          ? formData.thana.trim()
          : undefined,
      status: "active" as const,
      customer_tag:
        formData.customerTag && formData.customerTag.trim() !== ""
          ? new mongoose.Types.ObjectId(formData.customerTag)
          : undefined,
      total_order: 1,
    };
    customer = new CustomerModel(customerData);
    await customer.save();
  } else {
    // Sanitize offers: remove any offers with missing required fields
    if (customer.offers && customer.offers.length > 0) {
      const validOffers = customer.offers.filter(
        (offer: any) =>
          offer &&
          offer.title &&
          offer.offer_type &&
          offer.value !== undefined &&
          offer.value !== null &&
          offer.products &&
          offer.products.length > 0,
      );
      if (validOffers.length !== customer.offers.length) {
        customer.offers = validOffers;
      }
    }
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
      "No active payment method found. Please set up COD payment method.",
    );
  }

  const initialPaid = getInitialPaidAmount(formData);

  // Transform order data - exclude customer field from validation and convert ObjectIds to strings
  const orderData = {
    phone: formData.mobile,
    name: formData.name,
    email: formData.email || undefined,
    address: formData.address,
    shipping_address: formData.address,
    order_source: formData.orderSource ? formData.orderSource.toString() : null,
    order_tag: formData.orderTag ? formData.orderTag.toString() : null,
    customer_tag: formData.customerTag ? formData.customerTag.toString() : null,
    order_status: formData.orderStatus,
    payment_method: (
      paymentMethod as { _id: mongoose.Types.ObjectId }
    )._id.toString(), // Convert ObjectId to string
    payment_status: "unpaid" as const,
    // Notes will be handled separately via OrderNoteModel
    order_note: null,
    staff_note: null,
    packaging_note: null,
    reference_no: formData.referenceNo || null,
    shipping_charge: formData.shipping || 0,
    subtotal: formData.subtotal || 0,
    discount_type:
      formData.discountType === "percentage" ? "percentage" : "amount",
    discount_amount: formData.discountAmount || 0,
    grand_total: formData.grandTotal || 0,
    advance_payment: initialPaid,
    due_amount: (formData.grandTotal || 0) - initialPaid,
    courier_charge_to_me: formData.courierChargedToMe || 0,
    created_by: session.user.id?.toString() || null, // Convert to string if exists
    // Coupon fields - will be updated after coupon validation
    coupon_id: null,
    coupon_amount: formData.couponAmount || 0,
    // Attachment path from DigitalOcean Spaces
    attachment: attachmentPath || null,
  };

  // Transform items
  const items = formData.products.map((product: any) => ({
    product_variant_id: product.variantId,
    quantity: product.quantity,
    unit_price: product.unitPrice,
    subtotal: product.subtotal || 0,
    discount_type:
      product.discountType === "percentage"
        ? "percentage"
        : product.discount
          ? "amount"
          : "none",
    discount_amount: product.discount || 0,
    grand_total: product.subtotal || 0,
  }));

  return {
    orderData,
    items,
    customerId: customer._id,
    couponCode: formData.couponCode,
    payments: formData.payments || [],
    isNewCustomer,
    customerData: {
      name: formData.name,
      phone: normalizedPhone,
      email: formData.email,
      address: formData.address,
    },
  };
}

// Create order notes using OrderNote schema
async function createOrderNotes(
  orderId: mongoose.Types.ObjectId,
  formData: any,
  userId: string,
) {
  const notes = [];

  // Create order note (delivery note)
  if (formData.orderNote && formData.orderNote.trim() !== "") {
    const orderNote = await OrderNoteHelper.createOrderNote({
      order_id: orderId,
      content: formData.orderNote.trim(),
      created_by: userId,
    });
    notes.push(orderNote);
  }

  // Create staff note
  if (formData.staffNote && formData.staffNote.trim() !== "") {
    const staffNote = await OrderNoteHelper.createStaffNote({
      order_id: orderId,
      content: formData.staffNote.trim(),
      created_by: userId,
    });
    notes.push(staffNote);
  }

  // Create packaging note
  if (formData.packingNote && formData.packingNote.trim() !== "") {
    const packagingNote = await OrderNoteHelper.createPackagingNote({
      order_id: orderId,
      content: formData.packingNote.trim(),
      created_by: userId,
    });
    notes.push(packagingNote);
  }

  // Create courier note - shown in the order details page's Courier Note box
  // and sent to the courier (Steadfast note / Pathao special instruction)
  if (formData.courierNote && formData.courierNote.trim() !== "") {
    const courierNote = await OrderNoteHelper.createCourierNote({
      order_id: orderId,
      content: formData.courierNote.trim(),
      created_by: userId,
    });
    notes.push(courierNote);
  }

  return notes;
}

// Reduce stock when order status is 'in_courier'
async function reduceProductStock(items: any[], orderStatus: string) {
  if (orderStatus === "in_courier") {
    for (const item of items) {
      await ProductVariantModel.findByIdAndUpdate(
        item.product_variant_id,
        { $inc: { stock: -item.quantity } },
        { new: true },
      );
    }
  }
}

// Validate and update coupon usage
async function validateAndUseCoupon(couponCode?: string) {
  if (!couponCode || couponCode.trim() === "") {
    return null;
  }

  const coupon = await CouponModel.findOne({
    coupon_code: couponCode.trim(),
    status: "active",
  });

  if (!coupon) {
    throw new BadRequestError(`Coupon "${couponCode}" not found or inactive`);
  }

  // Check expiry
  const now = new Date();
  const expiryDate = new Date(coupon.expiry_date);
  if (expiryDate < now) {
    throw new BadRequestError(`Coupon "${couponCode}" has expired`);
  }

  // Check usage limit
  if (coupon.used_count >= coupon.maximum_use) {
    throw new BadRequestError(
      `Coupon "${couponCode}" has reached its usage limit`,
    );
  }

  // Increment usage count
  coupon.used_count += 1;
  await coupon.save();

  return coupon;
}

// Create order payment records
async function createOrderPayments(
  orderId: mongoose.Types.ObjectId,
  payments: any[],
  userId: string,
) {
  if (!payments || payments.length === 0) {
    return [];
  }

  const paymentRecords = await Promise.all(
    payments.map(async (payment, index) => {
      const paymentDoc = new OrderPaymentModel({
        order_id: orderId,
        amount: payment.amount,
        payment_method: payment.payment_method,
        note: payment.note || "",
        created_by: userId,
      });

      await paymentDoc.save();

      return paymentDoc.toJSON();
    }),
  );

  return paymentRecords;
}

/** Rules in priceDiscountRules.ts; this only loads permissions and prices. */
async function assertPriceAndDiscountAllowed(
  formData: z.infer<typeof orderFormSchema>,
) {
  const [canChangePrice, canGiveDiscount] = (await Promise.all([
    hasPermission(PERMISSIONS.ORDER.CUSTOMER_PRODUCT_PRICE),
    hasPermission(PERMISSIONS.ORDER.DISCOUNT_OPTION),
  ])) as boolean[];

  const listPriceById = new Map<string, number>();
  if (!canChangePrice) {
    const variants = await ProductVariantModel.find({
      _id: { $in: formData.products.map((p) => p.variantId) },
    })
      .select("regular_price special_price")
      .lean<{ _id: unknown; regular_price?: number; special_price?: number }[]>();
    for (const v of variants) listPriceById.set(String(v._id), listPrice(v));
  }

  const violation = priceOrDiscountViolation(
    formData,
    { canChangePrice, canGiveDiscount },
    listPriceById,
  );
  if (violation) throw new AuthorizationError(violation);
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();

    // If creator is TS agent, order will be marked as ts_sell and assigned to them (for incentive)
    const creatorAdmin = (await AdminModel.findById(session.user.id)
      .select("current_agent_type")
      .lean()) as { current_agent_type?: string } | null;
    const isCreatorTSAgent = creatorAdmin?.current_agent_type === "TS";

    // Check if request contains FormData (for file uploads)
    const contentType = request.headers.get("content-type");
    let body: any;
    let attachmentFile: File | null = null;

    if (contentType?.includes("multipart/form-data")) {
      const formData = await request.formData();

      // Extract attachment file if present
      attachmentFile = formData.get("attachment_file") as File | null;

      // Parse JSON fields from FormData
      body = {
        mobile: formData.get("mobile") as string,
        alternativeNumber: formData.get("alternativeNumber") as string,
        name: formData.get("name") as string,
        email: formData.get("email") as string,
        address: formData.get("address") as string,
        district: formData.get("district") as string,
        thana: formData.get("thana") as string,
        orderSource: formData.get("orderSource") as string,
        orderTag: formData.get("orderTag") as string,
        customerTag: formData.get("customerTag") as string,
        products: JSON.parse(formData.get("products") as string),
        orderStatus: formData.get("orderStatus") as string,
        orderNote: formData.get("orderNote") as string,
        staffNote: formData.get("staffNote") as string,
        packingNote: formData.get("packingNote") as string,
        courierNote: (formData.get("courierNote") as string) || "",
        date: formData.get("date") as string,
        referenceNo: formData.get("referenceNo") as string,
        subtotal: parseFloat(formData.get("subtotal") as string) || 0,
        discountAmount:
          parseFloat(formData.get("discountAmount") as string) || 0,
        discountType: formData.get("discountType") as string,
        shipping: parseFloat(formData.get("shipping") as string) || 0,
        grandTotal: parseFloat(formData.get("grandTotal") as string) || 0,
        advancePayment:
          parseFloat(formData.get("advancePayment") as string) || 0,
        courierChargedToMe:
          parseFloat(formData.get("courierChargedToMe") as string) || 0,
        couponCode: formData.get("couponCode") as string,
        couponAmount: parseFloat(formData.get("couponAmount") as string) || 0,
        couponType: formData.get("couponType") as string,
        payments: JSON.parse((formData.get("payments") as string) || "[]"),
      };
    } else {
      body = await request.json();
    }

    // Upload attachment to DigitalOcean Spaces if present
    let attachmentPath: string | undefined;
    if (attachmentFile && attachmentFile.size > 0) {
      try {
        const uploadResult = await uploadToSpaces({
          file: attachmentFile,
          folderName: "orders",
        });

        if (uploadResult.success && uploadResult.relativePath) {
          attachmentPath = uploadResult.relativePath;
        }
      } catch (uploadError) {
        console.error("Error uploading attachment:", uploadError);
        // Continue without attachment rather than failing the entire order
      }
    }

    // Validate form data
    const formData = orderFormSchema.parse(body);

    // Price and discount are typed in the browser, so check them here: a
    // hidden input alone does not stop a modified request.
    await assertPriceAndDiscountAllowed(formData);

    // Same status rule as the create form's dropdown (was UI-only)
    const missingStatus = await missingPermissions(
      permissionsToCreateOrderWithStatus(formData.orderStatus),
    );
    if (missingStatus.length > 0) {
      throw new AuthorizationError(permissionDeniedMessage(missingStatus));
    }

    // Recording money against an order requires ADD_PAYMENT — same permission
    // that gates the Order Payments section on the order details page.
    // Checked before any customer/order writes happen.
    const initialPaid = getInitialPaidAmount(formData);
    if (
      initialPaid > 0 &&
      !(await hasPermission(PERMISSIONS.ORDER.ADD_PAYMENT))
    ) {
      throw new AuthorizationError(
        "You do not have permission to add payments to an order.",
      );
    }
    if (initialPaid > (formData.grandTotal || 0)) {
      throw new BadRequestError("Total payments exceed the order grand total.");
    }

    // Check if the selected order source is "upsell" (required for TS agent incentive)
    // Matches: upsell, Upsell, UpSell, Up Sell, up sell, etc.
    const upsellOrderSource = await OrderSourceModel.findOne({
      name: { $regex: /up\s*sell/i },
    })
      .select("_id")
      .lean();

    console.log("Upsell Order Source:", upsellOrderSource);
    console.log("Form Data Order Source:", formData.orderSource);

    const isUpsellOrderSource =
      !!upsellOrderSource &&
      !!formData.orderSource &&
      formData.orderSource === upsellOrderSource._id.toString();

    // Transform form data to API schema format
    const transformedResult = await transformFormDataToOrderData(
      formData,
      session,
      attachmentPath,
    );
    // If transformFormDataToOrderData returns an error response, return it early
    if ("status" in transformedResult && "json" in transformedResult) {
      return transformedResult;
    }
    const {
      orderData,
      items,
      customerId,
      couponCode,
      payments,
      isNewCustomer,
      customerData,
    } = transformedResult;

    // Validate and update coupon if provided
    let usedCoupon = null;
    if (couponCode) {
      usedCoupon = await validateAndUseCoupon(couponCode);
      // Update order data with coupon ID
      orderData.coupon_id = usedCoupon._id.toString();
    }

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

    // 🔹 RECALCULATE GRAND TOTAL AND DUE AMOUNT WITH COUPON DISCOUNT
    let finalGrandTotal = validated.grand_total;
    let finalDueAmount = validated.due_amount ?? 0;

    if (usedCoupon && orderData.coupon_amount > 0) {
      // Calculate amount after order-level discount (before coupon)
      const discountAmount = validated.discount_amount ?? 0;
      const afterOrderDiscount = validated.subtotal - discountAmount;

      // Apply coupon discount
      let couponDiscountAmount = 0;
      if (usedCoupon.discount_type === "percentage") {
        couponDiscountAmount =
          (afterOrderDiscount * orderData.coupon_amount) / 100;
      } else {
        couponDiscountAmount = orderData.coupon_amount;
      }

      // Calculate final grand total with coupon
      const afterCoupon = Math.max(
        0,
        afterOrderDiscount - couponDiscountAmount,
      );
      const shippingCharge = validated.shipping_charge ?? 0;
      const courierCharge = validated.courier_charge_to_me ?? 0;
      finalGrandTotal = afterCoupon + shippingCharge + courierCharge;

      // Recalculate due amount
      const advancePayment = validated.advance_payment ?? 0;
      finalDueAmount = Math.max(0, finalGrandTotal - advancePayment);
    }

    // Paid amount must agree with the OrderPayment records created below,
    // otherwise later edits/deletes of those records drive paid_amount negative.
    const paidAmount = validated.advance_payment ?? 0;
    if (paidAmount > finalGrandTotal) {
      throw new BadRequestError(
        "Total payments exceed the order grand total after coupon discount.",
      );
    }

    // Generate invoice ID
    const invoiceId = await generateInvoiceId();

    // Create order (add customer field back) with corrected totals
    const { items: validatedItems, ...validatedOrderData } = validated;
    const orderPayload: Record<string, unknown> = {
      ...validatedOrderData,
      customer: customerId,
      invoice_id: invoiceId,
      grand_total: finalGrandTotal,
      due_amount: finalDueAmount,
      paid_amount: paidAmount,
      payment_status: getPaymentStatus(paidAmount, finalGrandTotal),
      coupon_discount_type: usedCoupon?.discount_type,
      coupon_discount_amount: usedCoupon
        ? usedCoupon.discount_type === "percentage"
          ? ((validatedOrderData.subtotal -
              (validatedOrderData.discount_amount ?? 0)) *
              orderData.coupon_amount) /
            100
          : orderData.coupon_amount
        : 0,
      coupon_code: usedCoupon?.coupon_code,
    };

    console.log(
      "Order Create Processing",
      isCreatorTSAgent,
      isUpsellOrderSource,
      session.user.id,
    );
    // TS Agent: when order is created from /admin/order-management/create by a TS agent, mark as ts_sell and assign to them (incentive = product total)
    // Only applies when the order source is "upsell"
    if (isCreatorTSAgent && isUpsellOrderSource && session.user.id) {
      orderPayload.sale_type = "ts_sell";
      orderPayload.assigned_to = new mongoose.Types.ObjectId(session.user.id);
      orderPayload.assign_by = new mongoose.Types.ObjectId(session.user.id);
      orderPayload.assigned_at = new Date();
    } else if (isUpsellOrderSource && !isCreatorTSAgent) {
      // If order source is upsell but creator is not TS agent, reject the order creation (incentive abuse prevention)
      throw new BadRequestError(
        "You are not authorized to create an upsell order. Please contact your administrator.",
      );
    } else if (session.user.role !== "superadmin" && session.user.id) {
      // Non-superadmin users: automatically assign the order to them
      orderPayload.assigned_to = new mongoose.Types.ObjectId(session.user.id);
      orderPayload.assign_by = new mongoose.Types.ObjectId(session.user.id);
      orderPayload.assigned_at = new Date();
    }
    const order = new OrderModel(orderPayload);
    await order.save();

    // Create order items
    const itemDocs = await Promise.all(
      validatedItems.map(async (item) => {
        const itemDoc = new OrderItemModel({ ...item, order_id: order._id });
        await itemDoc.save();
        return itemDoc.toJSON();
      }),
    );

    // Reduce stock if order status is 'in_courier'
    await reduceProductStock(validatedItems, formData.orderStatus);

    // Create order notes using OrderNote schema
    const notes = await createOrderNotes(order._id, formData, session.user.id);

    // Create order payment records if provided
    const paymentRecords = await createOrderPayments(
      order._id,
      payments,
      session.user.id,
    );

    // 🔹 ACTIVITY LOGGING FOR ORDER CREATION
    try {
      // 1. Log main order creation
      await logUserActivity(request, {
        userId: session.user.id,
        role: session.user.role || "admin",
        actionType: "create",
        entityType: "Order",
        entityId: order._id.toString(),
        description: `Created new order ${order.invoice_id} for customer ${formData.name} (${formData.mobile}) - Grand Total: ৳${formData.grandTotal}`,
        metadata: {
          orderId: order._id.toString(),
          invoiceId: order.invoice_id,
          customerName: formData.name,
          customerPhone: formData.mobile,
          orderStatus: formData.orderStatus,
          grandTotal: formData.grandTotal,
          subtotal: formData.subtotal,
          discount: formData.discountAmount,
          shipping: formData.shipping,
          advancePayment: formData.advancePayment,
          itemCount: validatedItems.length,
          hasPayments: payments && payments.length > 0,
          hasCoupon: !!couponCode,
        },
      });

      // 2. Log customer creation if new customer
      if (isNewCustomer) {
        await logUserActivity(request, {
          userId: session.user.id,
          role: session.user.role || "admin",
          actionType: "create",
          entityType: "Customer",
          entityId: customerId.toString(),
          description: `Created new customer ${customerData.name} (${customerData.phone}) during order ${order.invoice_id} creation`,
          metadata: {
            customerId: customerId.toString(),
            customerName: customerData.name,
            customerPhone: customerData.phone,
            customerEmail: customerData.email || null,
            customerAddress: customerData.address,
            orderId: order._id.toString(),
            invoiceId: order.invoice_id,
            createdDuringOrder: true,
          },
        });
      }

      // 3. Log order items creation
      for (let i = 0; i < validatedItems.length; i++) {
        const item = validatedItems[i];
        const originalProduct = formData.products[i];

        await logUserActivity(request, {
          userId: session.user.id,
          role: session.user.role || "admin",
          actionType: "create",
          entityType: "OrderItem",
          entityId: order._id.toString(),
          description: `Added product ${originalProduct.name} (${originalProduct.sku}) to order ${order.invoice_id} - Qty: ${item.quantity}, Unit Price: ৳${item.unit_price}, Subtotal: ৳${item.subtotal}`,
          metadata: {
            orderId: order._id.toString(),
            invoiceId: order.invoice_id,
            productVariantId: item.product_variant_id,
            productName: originalProduct.name,
            sku: originalProduct.sku,
            quantity: item.quantity,
            unitPrice: item.unit_price,
            subtotal: item.subtotal,
            discount: item.discount_amount || 0,
            discountType: item.discount_type,
          },
        });
      }

      // 4. Log stock reduction if order status is 'in_courier'
      if (formData.orderStatus === "in_courier") {
        for (let i = 0; i < validatedItems.length; i++) {
          const item = validatedItems[i];
          const originalProduct = formData.products[i];

          await logUserActivity(request, {
            userId: session.user.id,
            role: session.user.role || "admin",
            actionType: "update",
            entityType: "ProductVariant",
            entityId: order._id.toString(),
            description: `Reduced stock for ${originalProduct.sku} (${item.quantity} units) due to order ${order.invoice_id} with status 'in_courier'`,
            metadata: {
              orderId: order._id.toString(),
              invoiceId: order.invoice_id,
              productVariantId: item.product_variant_id,
              sku: originalProduct.sku,
              operation: "reduce",
              quantity: item.quantity,
              reason: "order_in_courier",
              orderStatus: formData.orderStatus,
            },
          });
        }
      }

      // 5. Log coupon usage if applicable
      if (usedCoupon) {
        await logUserActivity(request, {
          userId: session.user.id,
          role: session.user.role || "admin",
          actionType: "update",
          entityType: "Coupon",
          entityId: order._id.toString(),
          description: `Applied coupon ${usedCoupon.coupon_code} to order ${order.invoice_id} - Discount: ৳${formData.couponAmount} (Usage count: ${usedCoupon.used_count}/${usedCoupon.maximum_use})`,
          metadata: {
            orderId: order._id.toString(),
            invoiceId: order.invoice_id,
            couponId: usedCoupon._id.toString(),
            couponCode: usedCoupon.coupon_code,
            couponAmount: formData.couponAmount,
            couponType: formData.couponType,
            usageCount: usedCoupon.used_count,
            maximumUse: usedCoupon.maximum_use,
          },
        });
      }

      // 6. Log payment records creation
      if (paymentRecords && paymentRecords.length > 0) {
        const totalPaymentAmount = paymentRecords.reduce(
          (sum, payment) => sum + payment.amount,
          0,
        );

        await logUserActivity(request, {
          userId: session.user.id,
          role: session.user.role || "admin",
          actionType: "create",
          entityType: "OrderPayment",
          entityId: order._id.toString(),
          description: `Created ${paymentRecords.length} payment record(s) for order ${order.invoice_id} - Total Amount: ৳${totalPaymentAmount}`,
          metadata: {
            orderId: order._id.toString(),
            invoiceId: order.invoice_id,
            paymentCount: paymentRecords.length,
            totalAmount: totalPaymentAmount,
            paymentMethods: paymentRecords.map((p) => p.payment_method),
            paymentAmounts: paymentRecords.map((p) => p.amount),
          },
        });

        // Log individual payment records
        for (let i = 0; i < paymentRecords.length; i++) {
          const payment = paymentRecords[i];

          await logUserActivity(request, {
            userId: session.user.id,
            role: session.user.role || "admin",
            actionType: "create",
            entityType: "OrderPayment",
            entityId: order._id.toString(),
            description: `Recorded payment #${i + 1} for order ${
              order.invoice_id
            } - Method: ${payment.payment_method}, Amount: ৳${payment.amount}${
              payment.note ? `, Note: ${payment.note}` : ""
            }`,
            metadata: {
              orderId: order._id.toString(),
              invoiceId: order.invoice_id,
              paymentId: payment._id.toString(),
              paymentMethod: payment.payment_method,
              amount: payment.amount,
              note: payment.note || "",
              paymentIndex: i + 1,
            },
          });
        }
      }

      // 7. Log notes creation if any were created
      if (notes && notes.length > 0) {
        for (const note of notes) {
          await logUserActivity(request, {
            userId: session.user.id,
            role: session.user.role || "admin",
            actionType: "create",
            entityType: "OrderNote",
            entityId: order._id.toString(),
            description: `Added ${note.note_type} note to order ${
              order.invoice_id
            }: "${note.content.substring(0, 100)}${
              note.content.length > 100 ? "..." : ""
            }"`,
            metadata: {
              orderId: order._id.toString(),
              invoiceId: order.invoice_id,
              noteId: note._id.toString(),
              noteType: note.note_type,
              content: note.content,
            },
          });
        }
      }
    } catch (activityLogError) {
      console.error(
        "⚠️ Failed to log activity for order creation:",
        activityLogError,
      );
      // Don't fail the order creation if activity logging fails
    }

    // Send order-created SMS to customer (best-effort, non-blocking)

    const formattedPhone = formatPhoneNumber(customerData.phone || "");

    await sendSMS({
      templateKey: "order_created",
      phoneNumber: formattedPhone,
      variables: {
        customer_name: customerData.name || "",
        invoice_id: order.invoice_id || order._id.toString(),
        total_amount: (order.grand_total || 0).toFixed(2).toString(),
      },
    });

    // Send IVR call to customer (best-effort, non-blocking)
    const { sendIVRCallAfterOrder } =
      await import("@/features/admin/ivr/lib/ivrTrigger");
    await sendIVRCallAfterOrder({
      orderId: order._id,
      customerId: customerId,
      customerPhone: customerData.phone,
      customerName: customerData.name || "",
      invoiceId: order.invoice_id || "",
      orderAmount: order.grand_total,
      orderStatus: order.order_status,
    });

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
      .populate({
        path: "coupon_id",
        select: "coupon_code description discount_type coupon_amount",
        model: CouponModel,
      })
      .lean();

    // Attach items, notes, and payments to order response
    const responseOrder = {
      ...populatedOrder,
      items: itemDocs,
      notes: notes.map((note) => ({
        _id: note._id,
        note_type: note.note_type,
        content: note.content,
        status: note.status,
        created_by: note.created_by,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt,
      })),
      payments: paymentRecords,
    };

    return createSuccessResponse(
      responseOrder,
      StatusCodes.CREATED,
      "Order created successfully.",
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();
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
        "order_id",
      );
      orderIdsWithProductVariant = items.map((item: any) =>
        String(item.order_id),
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
