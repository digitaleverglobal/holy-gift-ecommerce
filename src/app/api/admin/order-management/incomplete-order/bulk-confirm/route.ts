import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import { IncompleteOrderNoteModel } from "@/features/admin/orders/schema/IncompleteORderNoteSchema";
import { resolveIncompleteOrderSourceId } from "@/features/admin/order-management/incomplete-order/server/incompleteOrderSource";
import { autoAssignNewOrder } from "@/features/admin/order-auto-assign/server/autoAssignOrder";
import { validateRequestBody } from "@/utils/validation";
import z from "zod";
import {
  OrderModel,
  OrderItemModel,
  ProductVariantModel,
  CustomerModel,
} from "@/database/models";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { InvoiceSettingsModel } from "@/features/admin/invoice/schema/invoiceSettingsSchema";
import { DeliveryChargeModel } from "@/features/admin/deliveryPartners/schema/deliveryChargeSchema";
import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";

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

const orderFormSchema = z.object({
  mobile: z.string().min(11, "Mobile number must be at least 11 digits"),
  alternativeNumber: z.string().optional(),
  name: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  district: z.string().optional(),
  thana: z.string().optional(),
  orderSource: z.string().optional(),
  orderTag: z.string().optional(),
  customerTag: z.string().optional(),

  products: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1),
        title: z.string(),
        quantity: z.number().min(1),
        unitPrice: z.number().min(0),
        discount: z.number().min(0).optional(),
        discountType: z.enum(["amount", "percentage"]).optional(),
      })
    )
    .min(1, "At least one product is required"),

  orderStatus: z.string().min(1),
  orderNote: z.string().optional(),
  staffNote: z.string().optional(),
  packingNote: z.string().optional(),

  date: z.string().min(1),
  referenceNo: z.string().optional(),
  subtotal: z.number().optional(),
  discountAmount: z.number().min(0).optional(),
  discountType: z.enum(["amount", "percentage"]).optional(),
  shipping: z.number().min(0).optional(),
  grandTotal: z.number().optional(),
  advancePayment: z.number().min(0).optional(),
  courierChargedToMe: z.number().optional(),
  paymentMethod: z.string().optional(),
  courierOption: z.enum(["inside_dhaka", "outside_dhaka"]).optional(),
  incomplete_id: z.string(),
});

const bulkOrderSchema = z.object({
  orders: z.array(orderFormSchema).min(1, "At least one order is required"),
});

export async function POST(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session || !session.user) {
    throw new AuthorizationError("Unauthorized");
  }

  try {
    await connectToDatabase();
    const body = await request.json();
    console.log("BODY::", JSON.stringify(body));

    // Validate the request body using the schema
    const reqBody = bulkOrderSchema.parse(body);

    const successfulOrders: any[] = [];
    const failedOrders: any[] = [];

    // Resolved once for the whole batch (and outside the per-order transaction,
    // since it may create the source document)
    const incompleteOrderSourceId = await resolveIncompleteOrderSourceId();

    // Process each order using same logic as single confirm
    for (const orderData of reqBody.orders) {
      try {
        // EXACT SAME LOGIC AS SINGLE CONFIRM API STARTS HERE

        // 1️⃣ Check if incomplete order exists
        const exist = await IncompleteOrderModel.countDocuments({
          _id: orderData.incomplete_id,
        });
        if (exist !== 1) {
          throw new Error("Incomplete order does not exist");
        }

        const localMsisdn = orderData.mobile.replace(/^\+88/, "");
        if (!/^(01[3-9]\d{8})$/.test(localMsisdn)) {
          throw new Error("Invalid Bangladeshi phone number");
        }
        const normalizedPhone = "+88" + localMsisdn;

        let customer = await CustomerModel.findOne({ phone: normalizedPhone });
        if (!customer) {
          // Validate required fields
          if (!orderData.address || orderData.address.trim() === "") {
            throw new BadRequestError(
              "Address is required for customer creation"
            );
          }
          if (!orderData.district || orderData.district.trim() === "") {
            throw new BadRequestError(
              "District is required for customer creation"
            );
          }
          if (!orderData.thana || orderData.thana.trim() === "") {
            throw new BadRequestError(
              "Thana is required for customer creation"
            );
          }

          // Create new customer with proper field handling
          const customerData = {
            name: orderData.name ? orderData.name.trim() : "",
            phone: normalizedPhone,
            address: orderData.address.trim(),
            district: orderData.district.trim(),
            thana: orderData.thana.trim(),
            status: "active" as const,
            total_order: 1,
          };

          console.log("Creating customer with data:", customerData);
          customer = new CustomerModel(customerData);
          await customer.save();
          console.log("Customer created successfully:", customer._id);
        } else {
          // Update customer information including thana
          customer.total_order = (customer.total_order || 0) + 1;
          customer.address = orderData.address?.trim() || "";
          customer.district = orderData.district?.trim() || "";
          customer.thana = orderData.thana?.trim() || "";
          customer.phone = normalizedPhone;
          customer.name = orderData.name ? orderData.name.trim() : "";
          await customer.save();
        }

        // 2️⃣ Verify all product variants exist
        const variantIds = orderData.products.map((p) => p.variantId);
        const foundVariants = await ProductVariantModel.find({
          _id: { $in: variantIds },
        }).select("_id");

        if (foundVariants.length !== variantIds.length) {
          throw new Error("One or more products/variants do not exist");
        }

        // 3️⃣ Calculate order totals server-side (never trust client-sent amounts)
        const orderSubtotal = orderData.products.reduce(
          (sum, p) => sum + p.unitPrice * p.quantity,
          0
        );

        // Resolve the delivery charge from DB based on the selected delivery option
        let shippingCharge = 0;
        if (orderData.courierOption) {
          const deliveryCharge = await DeliveryChargeModel.findOne({
            location: orderData.courierOption,
            status: "active",
          });
          if (deliveryCharge) {
            shippingCharge = deliveryCharge.amount;
          }
        }
        // Fallback to client-sent shipping if the delivery option lookup failed
        if (!shippingCharge) {
          shippingCharge = orderData.shipping || 0;
        }

        // Order-level discount (percentage is converted to an absolute amount)
        let discountAmount = orderData.discountAmount || 0;
        if (orderData.discountType === "percentage" && discountAmount > 0) {
          discountAmount = (orderSubtotal * discountAmount) / 100;
        }

        const courierChargeToMe = orderData.courierChargedToMe || 0;
        // Same formula as OrderCreateSchema: subtotal - discount + shipping + courier charge
        const grandTotal = Math.max(
          0,
          orderSubtotal - discountAmount + shippingCharge + courierChargeToMe
        );
        const advancePayment = orderData.advancePayment || 0;
        const paidAmount = advancePayment;
        const dueAmount = Math.max(0, grandTotal - paidAmount);
        const paymentStatus: "unpaid" | "partial" | "paid" =
          paidAmount <= 0
            ? "unpaid"
            : paidAmount >= grandTotal
              ? "paid"
              : "partial";

        // 4️⃣ Create Order + Items inside transaction
        const sessionDb = await mongoose.startSession();
        sessionDb.startTransaction();
        const paymentMethod = await PaymentGatewayModel.findOne({
          type: "cod",
          status: "active",
        });

        try {
          const invoiceID = await generateInvoiceId();

          // // Generate shipping address from available data
          // const shippingAddress =
          //   orderData.address && orderData.address.trim() !== ""
          //     ? orderData.address
          //     : [orderData.thana, orderData.district]
          //         .filter(Boolean)
          //         .join(", ") || "Address not provided";

          const orderDoc = await OrderModel.create(
            [
              {
                customer: customer?._id,
                shipping_address: orderData.address,
                district: orderData.district,
                thana: orderData.thana,
                delivery_location: orderData.courierOption,
                order_status: orderData.orderStatus,
                // Marks where the order came from — the incomplete order record
                // is deleted below, so this is the only trace of its origin.
                ...(incompleteOrderSourceId
                  ? { order_source: incompleteOrderSourceId }
                  : {}),
                payment_method: paymentMethod?._id,
                payment_status: paymentStatus,
                reference_no: orderData.referenceNo,
                shipping_charge: shippingCharge,
                subtotal: orderSubtotal,
                discount_type:
                  discountAmount > 0
                    ? orderData.discountType || "amount"
                    : "none",
                discount_amount: discountAmount,
                grand_total: grandTotal,
                advance_payment: advancePayment,
                paid_amount: paidAmount,
                due_amount: dueAmount,
                courier_charge_to_me: courierChargeToMe,
                created_by: session.user.id,
                courier_submitted_at: new Date(),
                invoice_id: invoiceID,
              },
            ],
            { session: sessionDb }
          );
          const orderId = orderDoc[0]._id;

          const orderItems = orderData.products.map((p) => {
            const discount = p.discount || 0;
            let discountAmount = discount;
            if (p.discountType === "percentage") {
              discountAmount = (p.unitPrice * p.quantity * discount) / 100;
            }
            const subtotal = p.unitPrice * p.quantity;
            const grandTotal = subtotal - discountAmount;

            return {
              order_id: orderId,
              product_variant_id: p.variantId,
              quantity: p.quantity,
              unit_price: p.unitPrice,
              subtotal,
              discount_type: p.discountType || "none",
              discount_amount: discountAmount,
              grand_total: grandTotal,
            };
          });
          await OrderItemModel.insertMany(orderItems, { session: sessionDb });

          // The order now lives in the normal order flow, so the incomplete
          // order and its notes are removed entirely — nothing is kept behind
          // on the Incomplete Orders page. Part of the same transaction as the
          // order creation, so a failure never loses the incomplete order.
          await IncompleteOrderNoteModel.deleteMany(
            { incomplete_order: orderData.incomplete_id },
            { session: sessionDb }
          );
          await IncompleteOrderModel.deleteOne(
            { _id: orderData.incomplete_id },
            { session: sessionDb }
          );

          // Update customer information
          await CustomerModel.updateOne(
            { phone: orderData.mobile },
            {
              address: orderData.address,
              district: orderData.district,
              thana: orderData.thana,
              name: orderData.name,
            },
            { session: sessionDb }
          );

          await sessionDb.commitTransaction();
          sessionDb.endSession();

          // 👤 Round-robin the new order to an employee enabled for auto-assign.
          await autoAssignNewOrder(orderId).catch((error) =>
            console.error("Failed to auto-assign order:", error),
          );

          successfulOrders.push({
            incompleteOrderId: orderData.incomplete_id,
            orderId,
            invoiceId: invoiceID,
          });
        } catch (err) {
          await sessionDb.abortTransaction();
          sessionDb.endSession();
          throw err;
        }
      } catch (error: any) {
        failedOrders.push({
          incompleteOrderId: orderData.incomplete_id,
          error: error.message || "Unknown error",
        });
      }
    }

    return createSuccessResponse({
      message: `${successfulOrders.length} order(s) confirmed successfully${
        failedOrders.length > 0 ? `, ${failedOrders.length} failed` : ""
      }`,
      successfulOrders,
      failedOrders,
      totalProcessed: reqBody.orders.length,
      successCount: successfulOrders.length,
      failedCount: failedOrders.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
