import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { StatusCodes } from "http-status-codes";
import { Types } from "mongoose";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { validateRequestBody } from "@/utils/validation";
import { createReturnPurchaseSchema } from "./schema";
import { ProductModel, ProductVariantModel } from "@/database/models";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import { ReturnPurchaseModel } from "@/features/admin/purchase/schema/return-purchse-schema-and-types";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.PURCHASE.RETURN]);
  if (denied) return denied;

  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    // Check permissions - adjust based on your permission system
    if (
      !session.user.role.includes("admin") &&
      !session.user.role.includes("manager")
    ) {
      throw new AuthorizationError("Insufficient permissions");
    }

    // Validate request body
    const returnPurchaseData = await validateRequestBody(
      request,
      createReturnPurchaseSchema
    );
    // Connect to database
    await connectToDatabase();

    // Convert string IDs to ObjectId
    const processedData = {
      ...returnPurchaseData,
      supplier_id: returnPurchaseData.supplier_id
        ? new Types.ObjectId(returnPurchaseData.supplier_id)
        : undefined,
      date: returnPurchaseData.date
        ? new Date(returnPurchaseData.date)
        : new Date(),
      items: returnPurchaseData.items.map((item) => ({
        variant_id: new Types.ObjectId(item.variantId),
        product_id: new Types.ObjectId(item.productId),
        regular_price: item.regular_price,
        return_unit: item.return_unit,
        subtotal: item.subtotal,
      })),
      created_by: new Types.ObjectId(session.user.id),
    };

    // Validate that all variants exist and have sufficient stock
    for (const item of processedData.items) {
      const variant = await ProductVariantModel.findById(item.variant_id);
      if (!variant) {
        throw new BadRequestError(
          `Product variant with ID ${item.variant_id} not found`
        );
      }

      // Check if variant has sufficient stock for return
      // Note: For returns, we're adding stock back, but we should still validate the variant exists
      if (variant.stock < item.return_unit && processedData.type !== "damage") {
        throw new BadRequestError(
          `Insufficient stock for variant ${variant.SKU}. Available: ${variant.stock}, Requested: ${item.return_unit}`
        );
      }

      // Validate that product exists
      const product = await ProductModel.findById(item.product_id);
      if (!product) {
        throw new BadRequestError(
          `Product with ID ${item.product_id} not found`
        );
      }
    }

    // Validate supplier exists if provided
    if (processedData.supplier_id) {
      const supplier = await SupplierModel.findById(processedData.supplier_id);
      if (!supplier) {
        throw new BadRequestError(
          `Supplier with ID ${processedData.supplier_id} not found`
        );
      }
    }

    // Additional validation for return-to-supplier type
    if (processedData.type === "return-to-supplier") {
      if (!processedData.supplier_id) {
        throw new BadRequestError(
          "Supplier is required for return-to-supplier type"
        );
      }

      // if (!processedData.supplier_returned_amount && processedData.supplier_returned_amount !== 0) {
      //     throw new BadRequestError("Supplier returned amount is required for return-to-supplier type");
      // }

      // // Validate financial calculations
      // const supplier = await SupplierModel.findById(processedData.supplier_id);
      // if (supplier) {
      //     const expectedSupplierDueNow = (supplier.previous_due || 0) - (processedData.supplier_returned_amount || 0);
      //     console.log({
      //         expectedSupplierDueNow,
      //         abs: Math.abs(processedData.supplier_due_now! - expectedSupplierDueNow),
      //         deuNow: processedData.supplier_due_now,
      //     });
      //     if (Math.abs(processedData.supplier_due_now! - expectedSupplierDueNow) > 0.01) {
      //         throw new BadRequestError("Supplier due calculation mismatch");
      //     }
      // }
    }

    // Create the return purchase record
    const returnPurchase = await ReturnPurchaseModel.create(processedData);

    // Update supplier's previous_due if this is a return-to-supplier type
    if (
      processedData.type === "return-to-supplier" &&
      processedData.supplier_id
    ) {
      const updatedSupplier = await SupplierModel.findByIdAndUpdate(
        processedData.supplier_id,
        { previous_due: processedData.supplier_due_now || 0 },
        { new: true }
      );

      if (!updatedSupplier) {
        throw new BadRequestError("Failed to update supplier due amount");
      }
    }

    // Populate the return purchase with related data
    await returnPurchase.populate([
      // {
      //     path: "supplier_id",
      //     select: "name email phone address previous_due",
      // },
      {
        path: "items.variant_id",
        select:
          "SKU regular_price special_price stock image_url barcode unit_price product_unit",
      },
      {
        path: "items.product_id",
        select: "title images slug status type category_id brand",
        populate: [
          { path: "category_id", select: "name" },
          { path: "brand", select: "name" },
        ],
      },
      // {
      //     path: "created_by",
      //     select: "name email",
      // },
    ]);

    return createSuccessResponse(
      {
        returnPurchase: {
          id: returnPurchase._id,
          type: returnPurchase.type,
          status: returnPurchase.status,
          return_total: returnPurchase.return_total,
          date: returnPurchase.date,
          invoice_no: returnPurchase.invoice_no,
          supplier: returnPurchase.supplier_id,
          items: returnPurchase.items,
          note: returnPurchase.note,
          created_by: returnPurchase.created_by,
          created_at: returnPurchase.created_at,
        },
      },
      StatusCodes.CREATED,
      "Return purchase created successfully"
    );
  } catch (error) {
    console.log("Error: ", error);
    return handleApiError(error);
  }
}
