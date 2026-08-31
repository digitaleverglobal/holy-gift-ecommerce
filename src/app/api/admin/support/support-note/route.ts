import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { SupportNoteModel } from "@/features/admin/support/schema/supportNote.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// GET - Fetch support notes
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized"), {
        status: 401,
      });
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(sendResponse(true, "", { data: [] }));
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const supportId = searchParams.get("supportId");

    if (!supportId) {
      return NextResponse.json(sendResponse(false, "Support ID is required"), {
        status: 400,
      });
    }

    const notes = await SupportNoteModel.find({
      support_id: supportId,
      status: "active",
    })
      .populate("created_by", "name email")
      .sort({ createdAt: -1 });

    return NextResponse.json(
      sendResponse(true, "Notes retrieved successfully", {
        data: notes,
      })
    );
  } catch (error: any) {
    console.error("Error fetching support notes:", error);
    return NextResponse.json(
      sendResponse(false, error.message || "Internal server error"),
      { status: 500 }
    );
  }
}

// POST - Create a new support note
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized"), {
        status: 401,
      });
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(sendResponse(true, "", { data: [] }));
    }

    await connectToDatabase();

    const body = await request.json();
    const { supportId, content } = body;

    if (!supportId || !content) {
      return NextResponse.json(
        sendResponse(false, "Support ID and content are required"),
        { status: 400 }
      );
    }

    if (content.trim().length === 0) {
      return NextResponse.json(sendResponse(false, "Note content cannot be empty"), {
        status: 400,
      });
    }

    if (content.length > 5000) {
      return NextResponse.json(
        sendResponse(false, "Note content cannot exceed 5000 characters"),
        { status: 400 }
      );
    }

    const note = await SupportNoteModel.create({
      support_id: supportId,
      content: content.trim(),
      created_by: session.user._id,
      status: "active",
    });

    // Populate the created_by field
    await note.populate("created_by", "name email");

    return NextResponse.json(
      sendResponse(true, "Note created successfully", {
        data: note,
      })
    );
  } catch (error: any) {
    console.error("Error creating support note:", error);
    return NextResponse.json(
      sendResponse(false, error.message || "Internal server error"),
      { status: 500 }
    );
  }
}

// PUT - Update a support note (optional - for future use)
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized"), {
        status: 401,
      });
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(sendResponse(true, "", { data: [] }));
    }

    await connectToDatabase();

    const body = await request.json();
    const { noteId, content } = body;

    if (!noteId || !content) {
      return NextResponse.json(
        sendResponse(false, "Note ID and content are required"),
        { status: 400 }
      );
    }

    const note = await SupportNoteModel.findById(noteId);

    if (!note) {
      return NextResponse.json(sendResponse(false, "Note not found"), {
        status: 404,
      });
    }

    note.content = content.trim();
    note.updated_by = session.user._id;
    await note.save();
    await note.populate("created_by", "name email");

    return NextResponse.json(
      sendResponse(true, "Note updated successfully", {
        data: note,
      })
    );
  } catch (error: any) {
    console.error("Error updating support note:", error);
    return NextResponse.json(
      sendResponse(false, error.message || "Internal server error"),
      { status: 500 }
    );
  }
}

// DELETE - Delete/archive a support note (optional - for future use)
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized"), {
        status: 401,
      });
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(sendResponse(true, "", { data: [] }));
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const noteId = searchParams.get("noteId");

    if (!noteId) {
      return NextResponse.json(sendResponse(false, "Note ID is required"), {
        status: 400,
      });
    }

    const note = await SupportNoteModel.findById(noteId);

    if (!note) {
      return NextResponse.json(sendResponse(false, "Note not found"), {
        status: 404,
      });
    }

    // Archive instead of delete
    note.status = "archived";
    await note.save();

    return NextResponse.json(
      sendResponse(true, "Note archived successfully")
    );
  } catch (error: any) {
    console.error("Error archiving support note:", error);
    return NextResponse.json(
      sendResponse(false, error.message || "Internal server error"),
      { status: 500 }
    );
  }
}
