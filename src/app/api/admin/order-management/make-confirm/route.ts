import {
  AdminModel,
  OrderModel,
  OrderItemModel,
  ProductVariantModel,
  ProductModel,
} from "@/database/models";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { NextRequest } from "next/server";
import z from "zod";
import mongoose from "mongoose";
import { connectToDatabase } from "@/database/db";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { StatusCodes } from "http-status-codes";
import { InvoiceSettingsModel } from "@/features/admin/invoice/schema/invoiceSettingsSchema";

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
  name: z.string().min(1, "Name is required"),
  email: z.string().optional(),
  address: z.string().min(1, "Address is required"),
  district: z.string().min(1, "District is required"),
  thana: z.string().min(1, "Thana is required"),
  areaVillage: z.string().min(1, "Area/Village is required"),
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
  incomplete_id: z.string(),
});

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("productId");

    await connectToDatabase();
    const productVariant = await ProductVariantModel.find({
      product_id: id,
    });
    return createSuccessResponse({
      productVariant,
      message: "Incomplete order note updated successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session || !session.user) {
    throw new AuthorizationError("Unauthorized");
  }

  try {
    await connectToDatabase();
    const reqBody = await validateRequestBody(request, orderFormSchema);

    // 1️⃣ Check if incomplete order exists
    const exist = await IncompleteOrderModel.countDocuments({
      _id: reqBody.incomplete_id,
    });
    if (exist !== 1) {
      throw new Error("Incomplete order does not exist");
    }

    const localMsisdn = reqBody.mobile.replace(/^\+88/, "");
    if (!/^(01[3-9]\d{8})$/.test(localMsisdn)) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid Bangladeshi phone number."
      );
    }
    const normalizedPhone = "+88" + localMsisdn;
    let customer = await CustomerModel.findOne({ phone: normalizedPhone });
    if (!customer) {
      // Validate required fields
      if (!reqBody.address || reqBody.address.trim() === "") {
        throw new BadRequestError("Address is required for customer creation");
      }
      if (!reqBody.district || reqBody.district.trim() === "") {
        throw new BadRequestError("District is required for customer creation");
      }
      if (!reqBody.thana || reqBody.thana.trim() === "") {
        throw new BadRequestError("Thana is required for customer creation");
      }
      if (!reqBody.areaVillage || reqBody.areaVillage.trim() === "") {
        throw new BadRequestError("Area/Village is required for customer creation");
      }

      // Create new customer with proper field handling
      const customerData = {
        name: reqBody.name.trim(),
        phone: normalizedPhone,
        address: reqBody.address.trim(),
        district: reqBody.district.trim(),
        thana: reqBody.thana.trim(),
        area_village: reqBody.areaVillage.trim(),
        status: "active" as const,
        total_order: 1,
      };

      console.log("Creating customer with data:", customerData);
      customer = new CustomerModel(customerData);
      await customer.save();
      console.log("Customer created successfully:", customer._id);
    } else {
      // Update customer information including thana and area_village
      customer.total_order = (customer.total_order || 0) + 1;
      customer.address = reqBody.address.trim();
      customer.district = reqBody.district.trim();
      customer.thana = reqBody.thana.trim();
      customer.area_village = reqBody.areaVillage.trim();
      customer.phone = normalizedPhone;
      customer.name = reqBody.name.trim();
      await customer.save();
    }

    // 2️⃣ Verify all product variants exist
    const variantIds = reqBody.products.map((p) => p.variantId);
    const foundVariants = await ProductVariantModel.find({
      _id: { $in: variantIds },
    }).select("_id");

    if (foundVariants.length !== variantIds.length) {
      throw new Error("One or more products/variants do not exist");
    }

    // 3️⃣ Create Order + Items inside transaction
    const sessionDb = await mongoose.startSession();
    sessionDb.startTransaction();
    const paymentMethod = await PaymentGatewayModel.findOne({
      type: "cod",
      status: "active",
    });

    try {
      const invoiceID = await generateInvoiceId();
      const orderDoc = await OrderModel.create(
        [
          {
            customer: customer?._id,
            shipping_address: reqBody.address,
            district: reqBody.district,
            thana: reqBody.thana,
            area_village: reqBody.areaVillage,
            order_status: reqBody.orderStatus,
            payment_method: paymentMethod?._id,
            reference_no: reqBody.referenceNo,
            subtotal: reqBody.subtotal || 0,
            discount_type: reqBody.discountType || "none",
            discount_amount: reqBody.discountAmount || 0,
            grand_total: reqBody.grandTotal || 0,
            advance_payment: reqBody.advancePayment || 0,
            courier_charge_to_me: reqBody.courierChargedToMe || 0,
            created_by: session.user.id,
            courier_submitted_at: new Date(),
            invoice_id: invoiceID,
          },
        ],
        { session: sessionDb }
      );
      const orderId = orderDoc[0]._id;

      const orderItems = reqBody.products.map((p) => {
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

      // Update incomplete order status
      await IncompleteOrderModel.updateOne(
        { _id: reqBody.incomplete_id },
        {
          status: "confirm",
        },
        { session: sessionDb }
      );

      // Update customer information
      await CustomerModel.updateOne(
        { phone: reqBody.mobile },
        {
          address: reqBody.address,
          district: reqBody.district,
          thana: reqBody.thana,
          area_village: reqBody.areaVillage,
          name: reqBody.name,
        },
        { session: sessionDb }
      );

      await sessionDb.commitTransaction();
      sessionDb.endSession();

      return createSuccessResponse({
        message: "Order transferred successfully",
        orderId,
      });
    } catch (err) {
      await sessionDb.abortTransaction();
      sessionDb.endSession();
      throw err;
    }
  } catch (error) {
    return handleApiError(error);
  }
}