import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateCollectionSchema } from "@/features/admin/collections/validation/collection.validation";
import { CollectionModel } from "@/features/admin/collections/schema/collection.schema";
import mongoose from "mongoose";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid collection ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find collection by ID
    const collection = await CollectionModel.findById(id).lean();

    if (!collection) {
      throw new NotFoundError("Collection not found");
    }

    return createSuccessResponse(collection);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid collection ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateCollectionSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if title is being updated and already exists
    if (updateData.title) {
      const existingCollection = await CollectionModel.findOne({
        title: { $regex: new RegExp(`^${updateData.title}$`, "i") },
        _id: { $ne: id },
      });

      if (existingCollection) {
        throw new BadRequestError("Collection title already exists");
      }
    }

    // Update collection
    const collection = await CollectionModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!collection) {
      throw new NotFoundError("Collection not found");
    }

    return createSuccessResponse(collection.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid collection ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete collection
    const collection = await CollectionModel.findByIdAndDelete(id);

    if (!collection) {
      throw new NotFoundError("Collection not found");
    }

    return createSuccessResponse({
      message: "Collection deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
