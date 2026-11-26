// app/api/order-management/incomplete-order/notes/route.ts
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
import { OrderModel } from "@/database/models";
import { IAdmin } from "@/features/admin/admins/types/admin.types";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { IncompleteOrderNoteModel } from "@/features/admin/orders/schema/IncompleteORderNoteSchema";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { NextRequest } from "next/server";
import z from "zod";

export async function PUT(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    const missing = await missingPermissions([PERMISSIONS.INCOMPLETE_ORDER.INCOMPLETE_CREATE_NOTE]);
    if (missing.length > 0) {
      throw new AuthorizationError(permissionDeniedMessage(missing));
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Validate request body
    const reqBody = await validateRequestBody(
      request,
      z.object({
        id: z.string().min(1, "Order ID is required"),
        note: z.string().min(1, "Note is required"),
      })
    );
    

    // Check if order exists
    const orderExists = await IncompleteOrderModel.findById(reqBody.id);
    if (!orderExists) {
      throw new Error("Order does not exist");
    }

    // Create new note
    const newNote = await IncompleteOrderNoteModel.create({
      content: reqBody.note,
      created_by: session.user.id, // Use the authenticated user's ID
      incomplete_order: reqBody.id,
    });

    // Populate the created_by field to return user info
    await newNote.populate("created_by", "name email");

    return createSuccessResponse({
      message: "Note added successfully",
      data: {
        note: {
          _id: newNote._id,
          content: newNote.content,
          created_by: {
            _id: newNote.created_by._id,
            name: (newNote?.created_by as IAdmin)?.name,
            email: (newNote?.created_by as IAdmin)?.email,
          },
          createdAt: newNote.createdAt,
          updatedAt: newNote.updatedAt,
        },
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// Add GET endpoint to fetch notes for an order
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

    const url = new URL(request.url);
    const orderId = url.searchParams.get("orderId");

    if (!orderId) {
      return createSuccessResponse(
        null,
        400,
        "Order ID is required"
      );
    }

    const notes = await IncompleteOrderNoteModel.find({
      incomplete_order: orderId,
    })
      .populate("created_by", "name email")
      .sort({ createdAt: -1 }) // Newest first
      .lean();

    return createSuccessResponse({
      data: notes,
    });
  } catch (error) {
    return handleApiError(error);
  }
}