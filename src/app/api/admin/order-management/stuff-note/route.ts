import OrderNoteModel from "@/features/admin/orders/schema/noteSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { permissionsToAddNote } from "@/features/admin/permission/lib/notePermission";
import {
  hasAnyPermission,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { NextRequest } from "next/server";
import z from "zod";

// GET - Fetch notes for orders (supports single order or batch)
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
    const orderIds = url.searchParams.get("orderIds"); // Comma-separated IDs for batch
    const noteType = url.searchParams.get("noteType") || "staff_note";

    // Handle batch request (multiple order IDs)
    if (orderIds) {
      const idsArray = orderIds.split(',').filter(id => id.trim());
      if (idsArray.length === 0) {
        return createSuccessResponse(
          null,
          400,
          "Order IDs are required"
        );
      }

      const notes = await OrderNoteModel.find({
        order_id: { $in: idsArray },
        note_type: noteType,
        status: "active",
      })
        .populate("created_by", "name email")
        .sort({ createdAt: -1 })
        .lean();

      // Group notes by order_id for easier consumption
      const notesByOrder: Record<string, any[]> = {};
      for (const note of notes) {
        const orderId = (note as any).order_id?.toString();
        if (orderId) {
          if (!notesByOrder[orderId]) {
            notesByOrder[orderId] = [];
          }
          notesByOrder[orderId].push(note);
        }
      }

      return createSuccessResponse({
        data: notesByOrder,
        batch: true,
      });
    }

    // Handle single order request
    if (!orderId) {
      return createSuccessResponse(
        null,
        400,
        "Order ID is required"
      );
    }

    const notes = await OrderNoteModel.find({
      order_id: orderId,
      note_type: noteType,
      status: "active",
    })
      .populate("created_by", "name email")
      .sort({ createdAt: -1 })
      .lean();

    return createSuccessResponse({
      data: notes || [],
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// PUT - Create a new note (always create, never upsert)
export async function PUT(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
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
        note_type: z.string().optional().default("staff_note"),
      })
    );

    const allowedBy = permissionsToAddNote(reqBody.note_type);
    if (allowedBy && !(await hasAnyPermission(allowedBy))) {
      throw new AuthorizationError(permissionDeniedMessage([allowedBy[0]]));
    }

    // Skip existence check for better performance
    // The order ID comes from the UI which validates it before sending
    // This prevents MongoDB timeouts during high load
    // const orderExists = await OrderModel.exists({ _id: reqBody.id });
    // if (!orderExists) {
    //   throw new Error("Order does not exist");
    // }

    // Create new note (instead of upsert)
    const newNote = await OrderNoteModel.create({
      order_id: reqBody.id,
      content: reqBody.note,
      created_by: session.user.id,
      note_type: reqBody.note_type,
      status: "active",
    });

    // Populate the created_by field to return user info
    await newNote.populate("created_by", "name email");

    // Extract populated user data safely
    const createdBy = (newNote as any).created_by;

    return createSuccessResponse({
      message: "Note added successfully",
      data: {
        note: {
          _id: newNote._id,
          content: newNote.content,
          created_by: createdBy ? {
            _id: createdBy._id,
            name: createdBy.name,
            email: createdBy.email,
          } : null,
          createdAt: newNote.createdAt,
          updatedAt: newNote.updatedAt,
        },
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
