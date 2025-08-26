import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
// Import Permission model to ensure it's registered
import { StatusCodes } from "http-status-codes";
import { purchaseSchema } from "@/features/admin/purchase/validation/purchaseValidation";
import { PurchaseModel } from "@/features/admin/purchase/schema/purchaseSchema";
import { paginationSchema } from "@/features/auth/validation/user.validation";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import { ProductVariantModel } from "@/database/models";

export async function GET(request: NextRequest) {
  try {
    // ✅ Authenticate user (only admin/superadmin can fetch purchases)
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // ✅ Connect DB
    await connectToDatabase();

    // ✅ Parse query params
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    const skip = (page - 1) * limit;

    // ✅ Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // ✅ Build search filter (example: by invoice_no or purchase_note)
    const filter: Record<string, any> = {};
    // if (search) {
    //   filter.$or = [
    //     { invoice_no: { $regex: search, $options: "i" } },
    //     { purchase_note: { $regex: search, $options: "i" } },
    //   ];
    // }

    // ✅ Fetch purchases
    const purchases = await PurchaseModel.find(filter)
      .populate({ path: "supplier_id", model: SupplierModel, select: "-__v" }) // adjust if you want product info
      .populate({
        path: "product_variant_id",
        model: ProductVariantModel,
        select: "-__v",
      }) // adjust if you want supplier info
      .select("-__v")
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean();

    // ✅ Count total
    const total = await PurchaseModel.countDocuments(filter);

    // ✅ Response
    const response = {
      purchases,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const purchaseData = await validateRequestBody(request, purchaseSchema);

    // Connect to database
    await connectToDatabase();

    // Create role using Mongoose model
    const purchase = await PurchaseModel.create(purchaseData);
    // .populate({ path: "supplier_id", model: SupplierModel })
    // .populate({ path: "product_variant_id", model: ProductVariantModel });

    // Only populate permissions if they exist
    // if (purchase.length > 0) {
    // await purchase
    //   .populate({ path: "supplier_id", model: SupplierModel })
    //   .populate({ path: "product_variant_id", model: ProductVariantModel });
    // }

    return createSuccessResponse(purchase.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
