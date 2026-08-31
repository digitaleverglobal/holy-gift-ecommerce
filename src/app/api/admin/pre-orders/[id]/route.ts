import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  PreOrderModel,
  PreOrderItemModel,
} from "@/features/admin/preOrder/schema/preOrderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { UserModel } from "@/features/auth/schema/user.schema";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import handleZodError from "@/utils/handleZodError";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import { ProductModel } from "@/database/models";

const updatePreOrderSchema = z.object({
  customer: z
    .object({
      name: z.string().min(1, "Customer name is required"),
      phone: z.string().min(11, "Phone number must be at least 11 digits"),
      alternative_phone: z.string().optional(),
      address: z.string().min(1, "Address is required"),
      district: z.string().min(1, "District is required"),
      thana: z.string().optional(),
    })
    .optional(),
  items: z
    .array(
      z.object({
        product_variant_id: z.string().min(1, "Product variant ID is required"),
        quantity: z.number().min(1, "Quantity must be at least 1"),
        unit_price: z.number().min(0, "Unit price must be at least 0"),
      })
    )
    .optional(),
  followup_date: z.string().optional(),
  followup_notes: z.string().optional(),
  followup_status: z
    .enum(["pending", "contacted", "closed", "lost"])
    .optional(),
  is_star_lead: z.boolean().optional(),
  order_status: z.string().optional(),
  assigned_to: z.string().optional(),
  order_source: z.string().optional(),
  order_tag: z.string().optional(),
  paid_amount: z.number().optional(),
  payment_note: z.string().optional(),
});

// GET - Get single pre-order
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return not found if active
    if (await isSafeModeActive()) {
      throw new NotFoundError("Pre-order not found");
    }

    await connectToDatabase();
    // const { id } = await params;
    // console.log(id, "pre-order id");
    const preOrder = await PreOrderModel.findById(params.id)
      .populate({
        path: "customer",
        model: CustomerModel,
        select:
          "name phone alternative_phone email address district thana total_order total_completed_order",
      })
      .populate({
        path: "assigned_to",
        model: AdminModel,
        select: "name email",
      })
      .populate({
        path: "order_source",
        select: "name",
        model: OrderSourceModel,
      })
      .populate({
        path: "order_tag",
        select: "name",
        model: OrderTagModel,
      })
      .lean();
    console.log(preOrder, "pre-order details");
    if (!preOrder) {
      throw new NotFoundError("Pre-order not found");
    }

    // Get pre-order items
    const orderItems = await PreOrderItemModel.find({ order_id: preOrder._id })
      .populate({
        path: "product_variant_id",
        select: "product_id SKU regular_price special_price stock image_url",
        populate: {
          path: "product_id",
          select: "title images",
          model: ProductModel,
        },
      })
      .lean();

    console.log(orderItems, "order items");

    return createSuccessResponse({
      preOrder,
      items: orderItems,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// PUT - Update pre-order
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    const { id } = params;
    const body = await request.json();

    console.log("PUT Request Body:", JSON.stringify(body, null, 2));
    console.log("Customer Data from body:", body.customer);

    const validated = await validateRequestBody(
      { json: async () => body } as any,
      updatePreOrderSchema
    );

    console.log("Validated Data:", JSON.stringify(validated, null, 2));

    const preOrder = await PreOrderModel.findById(id);
    if (!preOrder) {
      throw new NotFoundError("Pre-order not found");
    }

    const { customer: customerData, items, ...preOrderData } = validated;
    let updatedCustomerId = preOrder.customer;

    // Use any type for updateData to allow dynamic property assignment
    const updateData: any = { ...preOrderData };

    // Handle customer updates
    if (customerData) {
      // Normalize phone number
      const normalizedPhone = customerData.phone.startsWith("+88")
        ? customerData.phone
        : `+88${customerData.phone.replace(/^0/, "")}`;

      // Find or create customer
      let customer = await CustomerModel.findOne({ phone: normalizedPhone });
      if (!customer) {
        customer = await CustomerModel.create({
          ...customerData,
          phone: normalizedPhone,
          total_order: 0,
          total_completed_order: 0,
        });
      } else {
        // Update customer info
        console.log("Updating customer with data:", {
          name: customerData.name,
          address: customerData.address,
          district: customerData.district,
          thana: customerData.thana,
          alternative_phone: customerData.alternative_phone,
        });
        await CustomerModel.findByIdAndUpdate(customer._id, {
          name: customerData.name,
          address: customerData.address,
          district: customerData.district,
          thana: customerData.thana,
          alternative_phone: customerData.alternative_phone,
        });
      }

      updatedCustomerId = customer._id;
      updateData.customer = customer._id;
      updateData.shipping_address = customerData.address;
      updateData.district = customerData.district;
      updateData.thana = customerData.thana;
    }

    // Handle items updates
    if (items && items.length > 0) {
      // Delete existing items
      await PreOrderItemModel.deleteMany({ order_id: id });

      // Calculate new totals
      let subtotal = 0;
      const validatedItems = [];

      for (const item of items) {
        const itemSubtotal = item.quantity * item.unit_price;
        subtotal += itemSubtotal;

        validatedItems.push({
          ...item,
          subtotal: itemSubtotal,
          grand_total: itemSubtotal,
        });
      }

      // Create new items
      await Promise.all(
        validatedItems.map(async (item) => {
          const preOrderItem = new PreOrderItemModel({
            order_id: id,
            product_variant_id: item.product_variant_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            subtotal: item.subtotal,
            grand_total: item.grand_total,
          });
          await preOrderItem.save();
        })
      );

      // Update pre-order totals
      updateData.subtotal = subtotal;
      updateData.grand_total = subtotal;
      updateData.due_amount =
        subtotal - (updateData.paid_amount || preOrder.paid_amount || 0);
    }

    // Handle followup_date conversion
    if (updateData.followup_date) {
      updateData.followup_date = new Date(updateData.followup_date);
    }

    const updatedPreOrder = await PreOrderModel.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    )
      .populate({
        path: "customer",
        model: CustomerModel,
        select: "name phone alternative_phone email address district thana",
      })
      .populate({
        path: "assigned_to",
        model: UserModel,
        select: "name email",
      });

    // Log activity
    // await logUserActivity(request, {
    //   userId: session.user.id,
    //   role: session.user.role || "admin",
    //   actionType: "update",
    //   entityType: "pre_order",
    //   entityId: id,
    //   description: `Updated pre-order ${preOrder.invoice_id}`,
    //   ipAddress: "",
    //   userAgent: "",
    // });

    return createSuccessResponse(
      updatedPreOrder,
      StatusCodes.OK,
      "Pre-order updated successfully"
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return handleZodError(error);
    }
    return handleApiError(error);
  }
}

// DELETE - Delete pre-order
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    const { id } = params;

    const preOrder = await PreOrderModel.findById(id);
    if (!preOrder) {
      throw new NotFoundError("Pre-order not found");
    }

    // Delete associated pre-order items
    await PreOrderItemModel.deleteMany({ order_id: id });

    // Delete pre-order
    await PreOrderModel.findByIdAndDelete(id);

    // Log activity
    // await logUserActivity(request, {
    //   userId: session.user.id,
    //   role: session.user.role || "admin",
    //   actionType: "delete",
    //   entityType: "pre_order",
    //   entityId: id,
    //   description: `Deleted pre-order ${preOrder.invoice_id}`,
    //   ipAddress: "",
    //   userAgent: "",
    // });

    return createSuccessResponse(
      null,
      StatusCodes.OK,
      "Pre-order deleted successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
