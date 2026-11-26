import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import {
  OrderNoteModel,
  NOTE_TYPES,
} from "@/features/admin/orders/schema/noteSchema";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthenticationError,
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { permissionsToAddNote } from "@/features/admin/permission/lib/notePermission";
import {
  hasAnyPermission,
  permissionDeniedMessage,
} from "@/lib/permissions/server";


// Note type configurations for activity logging
const NOTE_TYPE_CONFIG = {
  order_note: {
    displayName: "Order Note",
    entityType: "Order",
    description: (content: string) =>
      `Added order note: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  staff_note: {
    displayName: "Staff Note",
    entityType: "Order",
    description: (content: string) =>
      `Added staff note: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  packaging_note: {
    displayName: "Packing Note",
    entityType: "Order",
    description: (content: string) =>
      `Added packing instruction: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  customer_note: {
    displayName: "Customer Note",
    entityType: "Order",
    description: (content: string) =>
      `Added customer note: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  payment_note: {
    displayName: "Payment Note",
    entityType: "Order",
    description: (content: string) =>
      `Added payment note: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  return_note: {
    displayName: "Return Note",
    entityType: "Order",
    description: (content: string) =>
      `Added return note: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  courier_note: {
    displayName: "Courier Note",
    entityType: "Order",
    description: (content: string) =>
      `Added courier note: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  status_note: {
    displayName: "Status Note",
    entityType: "Order",
    description: (content: string) =>
      `Added status note: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  follow_up_note: {
    displayName: "Follow-up Note",
    entityType: "Order",
    description: (content: string) =>
      `Added follow-up note: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  complaint_note: {
    displayName: "Complaint Note",
    entityType: "Order",
    description: (content: string) =>
      `Added complaint note: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  delivery_note: {
    displayName: "Delivery Note",
    entityType: "Order",
    description: (content: string) =>
      `Added delivery instruction: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
  special_note: {
    displayName: "Special Note",
    entityType: "Order",
    description: (content: string) =>
      `Added special handling note: ${content.substring(0, 100)}${
        content.length > 100 ? "..." : ""
      }`,
  },
} as const;

/**
 * POST /api/admin/order-management/post-note
 * Adds different types of notes to an order with comprehensive activity logging
 *
 * Supported Note Types:
 * - order_note: General order notes
 * - staff_note: Internal staff communication
 * - packaging_note: Packing instructions
 * - customer_note: Customer-related notes
 * - payment_note: Payment-related notes
 * - return_note: Return-related notes
 * - courier_note: Courier-related notes
 * - status_note: Status change notes
 * - follow_up_note: Follow-up notes
 * - complaint_note: Customer complaint notes
 * - delivery_note: Delivery instructions
 * - special_note: Special handling notes
 *
 * @param orderId - The order ID to add note to
 * @param noteType - Type of note (from NOTE_TYPES)
 * @param content - Note content
 */
export async function POST(req: Request) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthenticationError("Unauthorized");
    }

    await connectToDatabase();

    const { orderId, noteType, content } = await req.json();

    // 🔹 INPUT VALIDATION
    if (!orderId) {
      throw new BadRequestError("Order ID is required");
    }

    if (!noteType) {
      throw new BadRequestError("Note type is required");
    }

    if (!content || content.trim().length === 0) {
      throw new BadRequestError("Note content cannot be empty");
    }

    if (content.length > 5000) {
      throw new BadRequestError("Note content cannot exceed 5000 characters");
    }

    if (!NOTE_TYPES.includes(noteType)) {
      throw new BadRequestError(
        `Invalid note type. Allowed types: ${NOTE_TYPES.join(", ")}`
      );
    }

    // 🔹 PERMISSION (any one of the listed codes is enough)
    const allowedBy = permissionsToAddNote(String(noteType));
    if (allowedBy && !(await hasAnyPermission(allowedBy))) {
      throw new AuthorizationError(permissionDeniedMessage([allowedBy[0]]));
    }

    // 🔹 VERIFY ORDER EXISTS
    const order = await OrderModel.findById(orderId);
    if (!order) {
      throw new NotFoundError("Order not found");
    }

    // 🔹 CREATE NOTE
    const newNote = await OrderNoteModel.create({
      order_id: orderId,
      note_type: noteType,
      content: content.trim(),
      created_by: session.user._id,
      status: "active",
    });

    // Populate the created note with user details for response
    const populatedNote = await OrderNoteModel.findById(newNote._id)
      .populate("created_by", "name email")
      .lean();

    // 🔹 ACTIVITY LOGGING
    const noteConfig =
      NOTE_TYPE_CONFIG[noteType as keyof typeof NOTE_TYPE_CONFIG];

    await logUserActivity(req, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "create",
      entityType: noteConfig.entityType,
      entityId: orderId, // Using order ID as the main entity reference
      description: noteConfig.description(content),
      metadata: {
        orderId,
        noteId: newNote._id.toString(),
        noteType,
        contentLength: content.length,
        contentPreview: content.substring(0, 200),
        orderStatus: order.order_status,
        noteDisplayName: noteConfig.displayName,
      },
    });

    console.log(
      `✅ ${noteConfig.displayName} added to order ${orderId} by ${
        session.user.name || session.user.email
      }`
    );

    // 🔹 TRANSFORM RESPONSE
    const createdBy = populatedNote?.created_by as any; // Handle populated field
    const responseNote = {
      id: populatedNote?._id.toString(),
      orderId: populatedNote?.order_id.toString(),
      noteType: populatedNote?.note_type,
      content: populatedNote?.content,
      status: populatedNote?.status,
      createdAt: populatedNote?.createdAt?.toISOString(),
      updatedAt: populatedNote?.updatedAt?.toISOString(),
      addedBy: {
        id: createdBy?._id?.toString() || session.user._id,
        name: createdBy?.name || session.user.name || "Unknown User",
        email: createdBy?.email || session.user.email,
      },
    };

    return createSuccessResponse(
      responseNote,
      201,
      `${noteConfig.displayName} added successfully`
    );
  } catch (error) {
    console.error("❌ Error adding note:", error);
    return handleApiError(error);
  }
}
