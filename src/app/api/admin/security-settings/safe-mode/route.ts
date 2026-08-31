import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { handleApiError } from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { SecuritySettingsModel } from "@/features/admin/security-settings/schema/securitySettings.schema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { clearSafeModeCache } from "@/lib/security/safeModeCheck";
import { z } from "zod";
import mongoose from "mongoose";

const toggleSchema = z.object({
  safeMode: z.boolean(),
  password: z.string().min(1, "Password is required"),
});

// GET - Fetch current safe mode status (masteradmin only)
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Debug: Log session structure
    console.log("Security Settings GET - Session user:", {
      _id: session.user._id,
      id: session.user.id,
      sub: (session.user as any).sub,
      role: session.user.role,
    });

    // Only masteradmin can access
    if (session.user.role !== "masteradmin") {
      throw new AuthorizationError("Forbidden - MasterAdmin only");
    }

    await connectToDatabase();
    let settings = await SecuritySettingsModel.findOne({});

    if (!settings) {
      settings = new SecuritySettingsModel({ safeMode: false });
      await settings.save();
    }

    return NextResponse.json({
      success: true,
      data: { safeMode: settings.safeMode },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// PUT - Toggle safe mode (masteradmin only + password verification)
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Only masteradmin can toggle
    if (session.user.role !== "masteradmin") {
      throw new AuthorizationError("Forbidden - MasterAdmin only");
    }

    const body = await request.json();
    let validatedData: z.infer<typeof toggleSchema>;

    // Validate request body
    try {
      validatedData = toggleSchema.parse(body);
    } catch (validationError: any) {
      return NextResponse.json(
        { success: false, error: validationError.errors?.[0]?.message || "Invalid request data" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Debug: Log session structure
    console.log("Security Settings PUT - Session user:", {
      _id: session.user._id,
      id: session.user.id,
      sub: (session.user as any).sub,
      role: session.user.role,
    });

    // Verify password (need to explicitly select password field)
    const admin = await AdminModel.findById(session.user._id).select('+password');
    if (!admin || !(await admin.comparePassword(validatedData.password))) {
      return NextResponse.json(
        { success: false, error: "Invalid password" },
        { status: 401 }
      );
    }

    // Update or create settings
    let settings = await SecuritySettingsModel.findOne({});

    // Get user ID from session (handle different possible locations)
    const userId = session.user._id || session.user.id || (session.user as any).sub;

    console.log("User ID for updatedBy:", userId);
    console.log("Settings exists:", !!settings);
    console.log("New safe mode value:", validatedData.safeMode);

    // Convert string ID to ObjectId if we have a valid userId
    let userObjectId: mongoose.Types.ObjectId | undefined;
    try {
      userObjectId = userId ? new mongoose.Types.ObjectId(userId) : undefined;
      console.log("Converted ObjectId:", userObjectId?.toString());
    } catch (error) {
      console.error("Failed to convert userId to ObjectId:", userId, error);
    }

    try {
      if (settings) {
        console.log("Updating existing settings");
        settings.safeMode = validatedData.safeMode;
        // Only update updatedBy if we have a valid userId
        if (userObjectId) {
          settings.updatedBy = userObjectId;
        }
        await settings.save();
        console.log("Settings saved successfully");
      } else {
        console.log("Creating new settings");
        const createData: any = {
          safeMode: validatedData.safeMode,
        };
        // Only add updatedBy if we have a valid userId
        if (userObjectId) {
          createData.updatedBy = userObjectId;
        }
        settings = new SecuritySettingsModel(createData);
        await settings.save();
        console.log("New settings saved successfully");
      }
    } catch (saveError: any) {
      console.error("Error saving settings:", saveError);
      console.error("Error details:", {
        name: saveError?.name,
        message: saveError?.message,
        stack: saveError?.stack,
      });
      throw saveError;
    }

    // Clear cache so new status takes effect immediately
    clearSafeModeCache();

    return NextResponse.json({
      success: true,
      data: { safeMode: settings.safeMode },
      message: `Safe mode ${validatedData.safeMode ? "enabled" : "disabled"} successfully`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
