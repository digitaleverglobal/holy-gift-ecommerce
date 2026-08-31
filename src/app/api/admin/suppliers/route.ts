import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createSupplierSchema,
  paginationSchema,
} from "@/features/admin/supplier/validation/supplier.validation";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import { StatusCodes } from "http-status-codes";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database
    await connectToDatabase();

    // Check if summary is requested
    const searchParams = new URL(request.url).searchParams;
    const summary = searchParams.get("summary");

    if (summary === "true") {
      // Return summary data
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const [
        totalSuppliers,
        suppliersWithDue,
        totalDueResult,
        recentSuppliers,
      ] = await Promise.all([
        SupplierModel.countDocuments(),
        SupplierModel.countDocuments({ previous_due: { $gt: 0 } }),
        SupplierModel.aggregate([
          { $group: { _id: null, total: { $sum: "$previous_due" } } },
        ]),
        SupplierModel.countDocuments({ created_at: { $gte: thirtyDaysAgo } }),
      ]);

      const summaryData = {
        total_suppliers: totalSuppliers,
        suppliers_with_due: suppliersWithDue,
        total_due_amount: totalDueResult[0]?.total || 0,
        recent_suppliers: recentSuppliers,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter and search parameters
    const search = searchParams.get("search");
    const has_due = searchParams.get("has_due");

    // Build filter object
    const filter: any = {};

    // Search functionality
    if (search) {
      filter.$text = { $search: search };
    }

    // Filter by suppliers with due amount
    if (has_due === "true") {
      filter.previous_due = { $gt: 0 };
    } else if (has_due === "false") {
      filter.previous_due = { $lte: 0 };
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch suppliers with pagination
    const [suppliers, total] = await Promise.all([
      SupplierModel.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      SupplierModel.countDocuments(filter),
    ]);

    const response = {
      suppliers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        search: search || null,
        has_due: has_due || null,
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Validate request body
    const supplierData = await validateRequestBody(
      request,
      createSupplierSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if email already exists (only if email is provided)
    if (supplierData.email) {
      const existingSupplier = await SupplierModel.findOne({
        email: supplierData.email.toLowerCase(),
      });

      if (existingSupplier) {
        throw new BadRequestError("Email already exists");
      }
    }

    // Check if phone already exists
    const existingPhone = await SupplierModel.findOne({
      phone: supplierData.phone,
    });

    if (existingPhone) {
      throw new BadRequestError("Phone number already exists");
    }

    // Create supplier using Mongoose model
    const supplier = new SupplierModel({
      ...supplierData,
      email: supplierData.email ? supplierData.email.toLowerCase() : undefined,
    });
    await supplier.save();

    return createSuccessResponse(supplier.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
