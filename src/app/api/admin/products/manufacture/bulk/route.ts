import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { connectToDatabase } from "@/database/db";
import { ManufactureModel } from "@/features/admin/products/schema/manufacture.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";
import { StatusCodes } from "http-status-codes";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.MANUFACTURE.VIEW]);
  if (denied) return denied;

    try {
        const session = await getServerAuthSession();
        if (!session || !session.user) {
            throw new AuthorizationError("Unauthorized");
        }

        if (!session.user.role.includes('admin')) {
            throw new AuthorizationError("Insufficient permissions. Admin access required.");
        }

        const { ids } = await request.json();

        if (!Array.isArray(ids) || ids.length === 0) {
            throw new BadRequestError("Array of manufacture IDs is required");
        }

        await connectToDatabase();

        // Find all manufacture records to be deleted
        const manufactures = await ManufactureModel.find({ _id: { $in: ids } });

        if (manufactures.length === 0) {
            throw new NotFoundError("No manufacture records found for the provided IDs");
        }

        // Perform bulk delete
        const deleteResult = await ManufactureModel.deleteMany({ _id: { $in: ids } });

        return createSuccessResponse(
            {
                deletedCount: deleteResult.deletedCount,
                totalRequested: ids.length
            },
            StatusCodes.OK,
            `Bulk delete completed. Successfully deleted ${deleteResult.deletedCount} out of ${ids.length} records.`
        );

    } catch (error) {
        console.error("Error in bulk delete:", error);
        return handleApiError(error);
    }
}