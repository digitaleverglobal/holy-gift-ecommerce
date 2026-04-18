import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  OrderNoteModel,
  NOTE_TYPES,
  NOTE_STATUS,
} from "@/features/admin/orders/schema/noteSchema";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";

// Validation schemas
const CreateNoteSchema = z.object({
  note_type: z.enum(NOTE_TYPES),
  content: z.string().min(1, "Note content is required"),
  status: z.enum(NOTE_STATUS).default("active"),
});

const UpdateNoteSchema = z.object({
  content: z.string().min(1, "Note content is required").optional(),
  status: z.enum(NOTE_STATUS).optional(),
});

// Helper function to get client info
function getClientInfo(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded
    ? forwarded.split(",")[0].trim()
    : request.headers.get("x-real-ip") || "unknown";
  const userAgent = request.headers.get("user-agent") || "unknown";

  return { ip, userAgent };
}

// Helper function to log activity
async function logActivity(
  orderId: string,
  adminId: string,
  actionType: string,
  details: string,
  clientInfo: { ip: string; userAgent: string },
  oldData?: any,
  newData?: any
) {
  try {
    await ActivityLogModel.create({
      user_id: new mongoose.Types.ObjectId(adminId),
      role: "admin",
      action_type:
        actionType === "NOTE_CREATED"
          ? "create"
          : actionType === "NOTE_UPDATED"
          ? "update"
          : actionType === "NOTE_DELETED"
          ? "delete"
          : "other",
      entity_type: "Order",
      entity_id: orderId,
      description: details,
      ip_address: clientInfo.ip,
      user_agent: clientInfo.userAgent,
      device_info: {
        type: "unknown", // You can enhance this by parsing user agent
      },
      status: "success",
      metadata: {
        oldData,
        newData,
      },
    });
  } catch (error) {
    console.error("Failed to create activity log:", error);
    console.error("ActivityLog error details:", {
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
    });
    // Don't throw error as this is not critical for the main operation
  }
}

// GET - Fetch all notes for an order
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();

    const authSession = await getServerAuthSession();
    if (!authSession?.user?.id) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id: orderId } = await params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json(
        { status: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    const order = await OrderModel.findById(orderId);
    if (!order) {
      return NextResponse.json(
        { status: false, message: "Order not found" },
        { status: 404 }
      );
    }

    const notes = await OrderNoteModel.find({ order_id: orderId })
      .populate("created_by", "name email")
      .populate("updated_by", "name email")
      .sort({ createdAt: -1 });

    const groupedNotes = NOTE_TYPES.reduce((acc, noteType) => {
      acc[noteType] = notes.filter((note) => note.note_type === noteType);
      return acc;
    }, {} as Record<string, any[]>);

    return NextResponse.json({
      status: true,
      message: "Notes retrieved successfully",
      data: {
        notes,
        groupedNotes,
        totalCount: notes.length,
      },
    });
  } catch (error) {
    console.error("Error fetching notes:", error);
    console.error("Error details:", {
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
    });
    return NextResponse.json(
      {
        status: false,
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// POST - Create a new note for an order
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();

    const authSession = await getServerAuthSession();
    if (!authSession?.user?.id) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id: orderId } = await params;
    const body = await request.json();
    const clientInfo = getClientInfo(request);

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json(
        { status: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    const validation = CreateNoteSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          status: false,
          message: "Validation failed",
          errors: validation.error.issues,
        },
        { status: 400 }
      );
    }

    const { note_type, content, status } = validation.data;

    const order = await OrderModel.findById(orderId);
    if (!order) {
      return NextResponse.json(
        { status: false, message: "Order not found" },
        { status: 404 }
      );
    }

    const newNote = new OrderNoteModel({
      order_id: orderId,
      note_type: note_type,
      content: content,
      status: status,
      created_by: authSession.user.id,
      updated_by: authSession.user.id,
    });

    await newNote.save();
    await newNote.populate("created_by", "name email");

    await logActivity(
      orderId,
      authSession.user.id,
      "NOTE_CREATED",
      `Created ${note_type} note`,
      clientInfo,
      null,
      {
        noteId: newNote._id,
        noteType: note_type,
        noteContent: content,
      }
    );

    return NextResponse.json({
      status: true,
      message: "Note created successfully",
      data: newNote,
    });
  } catch (error) {
    console.error("Error creating note:", error);
    console.error("Error details:", {
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
    });
    return NextResponse.json(
      {
        status: false,
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// PUT - Update a specific note
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();

    const authSession = await getServerAuthSession();
    if (!authSession?.user?.id) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const noteId = searchParams.get("noteId");
    const body = await request.json();
    const clientInfo = getClientInfo(request);

    if (!noteId || !mongoose.Types.ObjectId.isValid(noteId)) {
      return NextResponse.json(
        { status: false, message: "Invalid note ID" },
        { status: 400 }
      );
    }

    const validation = UpdateNoteSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          status: false,
          message: "Validation failed",
          errors: validation.error.issues,
        },
        { status: 400 }
      );
    }

    const existingNote = await OrderNoteModel.findById(noteId);
    if (!existingNote) {
      return NextResponse.json(
        { status: false, message: "Note not found" },
        { status: 404 }
      );
    }

    const oldData = existingNote.toObject();
    const updateData = {
      content: validation.data.content,
      status: validation.data.status,
      updated_by: authSession.user.id,
      updatedAt: new Date(),
    };

    const updatedNote = await OrderNoteModel.findByIdAndUpdate(
      noteId,
      updateData,
      { new: true }
    ).populate("created_by updated_by", "name email");

    await logActivity(
      existingNote.order_id.toString(),
      authSession.user.id,
      "NOTE_UPDATED",
      `Updated ${existingNote.note_type} note`,
      clientInfo,
      oldData,
      updatedNote?.toObject()
    );

    return NextResponse.json({
      status: true,
      message: "Note updated successfully",
      data: updatedNote,
    });
  } catch (error) {
    console.error("Error updating note:", error);
    console.error("Error details:", {
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json(
      {
        status: false,
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// DELETE - Delete a specific note
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();

    const authSession = await getServerAuthSession();
    if (!authSession?.user?.id) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const noteId = searchParams.get("noteId");
    const clientInfo = getClientInfo(request);

    if (!noteId || !mongoose.Types.ObjectId.isValid(noteId)) {
      return NextResponse.json(
        { status: false, message: "Invalid note ID" },
        { status: 400 }
      );
    }

    const existingNote = await OrderNoteModel.findById(noteId);
    if (!existingNote) {
      return NextResponse.json(
        { status: false, message: "Note not found" },
        { status: 404 }
      );
    }

    const noteData = existingNote.toObject();

    await OrderNoteModel.findByIdAndDelete(noteId);

    await logActivity(
      existingNote.order_id.toString(),
      authSession.user.id,
      "NOTE_DELETED",
      `Deleted ${existingNote.note_type} note`,
      clientInfo,
      noteData,
      null
    );

    return NextResponse.json({
      status: true,
      message: "Note deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting note:", error);
    console.error("Error details:", {
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json(
      {
        status: false,
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
