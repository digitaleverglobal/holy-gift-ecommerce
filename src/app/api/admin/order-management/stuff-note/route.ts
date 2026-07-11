import { OrderModel } from "@/database/models";
import { IAdmin } from "@/features/admin/admins/types/admin.types";
import OrderNoteModel from "@/features/admin/orders/schema/noteSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { NextRequest } from "next/server";
import z from "zod";

// GET - Fetch all notes for an order
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const url = new URL(request.url);
    const orderId = url.searchParams.get("orderId");
    const noteType = url.searchParams.get("noteType") || "staff_note";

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
      .sort({ createdAt: -1 }) // Newest first
      .lean();

    return createSuccessResponse({
      data: notes || [], // Ensure we always return an array
    });

    return createSuccessResponse({
      data: notes,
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

    // Validate request body
    const reqBody = await validateRequestBody(
      request,
      z.object({
        id: z.string().min(1, "Order ID is required"),
        note: z.string().min(1, "Note is required"),
        note_type: z.string().optional().default("staff_note"),
      })
    );

    const exist = await OrderModel.countDocuments({ _id: reqBody.id });
    if (exist !== 1) {
      throw new Error("Order does not exist");
    }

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

    return createSuccessResponse({
      message: "Note added successfully",
      data: {
        note: {
          _id: newNote._id,
          content: newNote.content,
          created_by: {
            _id: (newNote.created_by as any)._id,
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
