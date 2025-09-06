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
import { PurchaseItemModel } from "@/features/admin/purchase/schema/purchaseItemSchema";
import mongoose from "mongoose";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";

export async function GET(request: NextRequest) {
  try {
    // ✅ Authenticate user (only admin/superadmin)
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // ✅ Connect DB
    await connectToDatabase();

    // ✅ Parse query params
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order, search } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    const skip = (page - 1) * limit;

    // ✅ Extract extra filters
    const supplierId = searchParams.get("supplier_id");
    const startDate = searchParams.get("start_date"); // ISO string
    const endDate = searchParams.get("end_date"); // ISO string

    // ✅ Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // ✅ Build filter
    const filter: Record<string, any> = {};

    if (search) {
      const isNumeric = /^\d+$/.test(search); // check if search is all digits
      if (isNumeric) {
        filter.$or = [
          { invoice_no: parseInt(search, 10) }, // number match
          { purchase_note: { $regex: search, $options: "i" } },
        ];
      } else {
        filter.$or = [{ purchase_note: { $regex: search, $options: "i" } }];
      }
    }

    if (supplierId) {
      filter.supplier_id = supplierId;
    }

    if (startDate || endDate) {
      filter.purchase_date = {};
      if (startDate) {
        filter.purchase_date.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.purchase_date.$lte = new Date(endDate);
      }
    }

    // ✅ Fetch purchases
    const purchases = await PurchaseModel.find(filter)
      .populate({
        path: "supplier_id",
        model: SupplierModel,
        select: "-__v",
      })
      .populate({
        path: "items", // virtual from Purchase → PurchaseItem
        populate: {
          path: "product_variant_id",
          model: ProductVariantModel,
          select: "-__v",
        },
      })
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

    return createSuccessResponse(response, StatusCodes.OK);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 🔐 Authenticate user (admin/superadmin required)
    const auth = await getServerAuthSession();
    if (!auth || !auth.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // 📝 Validate request body
    const purchaseData = await validateRequestBody(request, purchaseSchema);
    const { items, ...purchaseCore } = purchaseData;

    await connectToDatabase();

    // 🛒 1. Create the purchase
    const purchase = await PurchaseModel.create([purchaseCore], { session });
    const purchaseDoc = purchase[0]; // create([]) returns array when session is passed

    // 💰 2. Update supplier due
    const supplierdue = await SupplierModel.findByIdAndUpdate(
      purchaseCore.supplier_id,
      { $inc: { previous_due: purchaseCore.supplier_due_now } },
      { session }
    );

    // 📦 3. Create purchase items + update stock
    if (items && items.length > 0) {
      const purchaseItems = items.map((item: any) => ({
        ...item,
        purchase_id: purchaseDoc._id,
      }));

      await PurchaseItemModel.insertMany(purchaseItems, { session });

      // 🔹 Update product variant stock for each item
      for (const item of items) {
        await ProductVariantModel.findByIdAndUpdate(
          item.product_variant_id,
          {
            $inc: { stock: item.purchase_unit },
          },
          { new: true, session }
        );
      }
    }

    // ✅ Commit transaction
    await session.commitTransaction();
    session.endSession();

    // 📜 Log user activity
    await logUserActivity(request, {
      userId: auth.user._id,
      role: auth.user.role,
      actionType: "create",
      entityType: "purchase",
      entityId: purchaseDoc._id.toString(),
      description: `${auth.user.name} created purchase for supplier ${supplierdue.name}`,
      ipAddress:
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        "unknown",
      userAgent: request.headers.get("user-agent") || "unknown",
      metadata: {
        purchase_id: purchaseDoc._id.toString(),
        supplier_name: supplierdue.name,
        item_count: items?.length || 0,
        items,
      },
    });

    // 📤 Return purchase with populated items
    const purchaseWithItems = await PurchaseModel.findById(purchaseDoc._id)
      .populate("items")
      .exec();

    return createSuccessResponse(
      purchaseWithItems?.toJSON(),
      StatusCodes.CREATED
    );
  } catch (error) {
    // ❌ Rollback if error
    await session.abortTransaction();
    session.endSession();
    return handleApiError(error);
  }
}

// export async function POST(request: NextRequest) {
//   try {
//     // Authenticate user (admin/superadmin required)
//     const session = await getServerAuthSession();
//     if (!session || !session.user) {
//       throw new AuthorizationError("Unauthorized");
//     }

//     // Validate request body
//     const purchaseData = await validateRequestBody(request, purchaseSchema);

//     /**
//      * purchaseData structure should look like:
//      * {
//      *   supplier_id: "...",
//      *   purchase_date: "...",
//      *   invoice_no: 123,
//      *   product_total: 2000,
//      *   discount_amount: 100,
//      *   supplier_payable_amount: 1900,
//      *   supplier_paid_amount: 1000,
//      *   supplier_due_now: 900,
//      *   supplier_total_due: 5000,
//      *   other_cost: 50,
//      *   grand_total: 1950,
//      *   purchase_note: "Second order",
//      *   items: [
//      *     { product_variant_id: "...", unit_cost: 100, purchase_unit: 5, subtotal: 500 },
//      *     { product_variant_id: "...", unit_cost: 200, purchase_unit: 3, subtotal: 600 }
//      *   ]
//      * }
//      */

//     await connectToDatabase();

//     // Extract items and purchase core fields
//     const { items, ...purchaseCore } = purchaseData;

//     // Create the purchase (without items)
//     const purchase = await PurchaseModel.create(purchaseCore);

//     // ✅ updating due for supplier
//     // if (purchaseCore.supplier_due_now > 0) {
//     await SupplierModel.findByIdAndUpdate(
//       purchaseCore.supplier_id,
//       { $inc: { previous_due: purchaseCore.supplier_due_now } },
//       { new: true }
//     );
//     // }

//     // Create purchase items linked to purchase._id
//     if (items && items.length > 0) {
//       const purchaseItems = items.map((item: any) => ({
//         ...item,
//         purchase_id: purchase._id,
//       }));

//       await PurchaseItemModel.insertMany(purchaseItems);
//     }

//     // Return purchase with populated items
//     const purchaseWithItems = await PurchaseModel.findById(purchase._id)
//       .populate("items") // virtual
//       .exec();

//     return createSuccessResponse(
//       purchaseWithItems?.toJSON(),
//       StatusCodes.CREATED
//     );
//   } catch (error) {
//     return handleApiError(error);
//   }
// }
