import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import {
  profileUpdateSchema,
  passwordUpdateSchema,
} from "@/features/admin/profile/schema/profile.schema";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/database/db";

// GET /api/admin/profile - Get current admin profile
export async function GET() {
  try {
    const session = await getServerAuthSession();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const admin = await AdminModel.findById(session.user.id)
      .populate("admin_role", "name")
      .select("-password");

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Admin not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: admin,
    });
  } catch (error) {
    console.error("Error fetching admin profile:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/profile - Update admin profile
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { type, ...data } = body;

    await connectToDatabase();

    const admin = await AdminModel.findById(session.user.id);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Admin not found" },
        { status: 404 }
      );
    }

    if (type === "password") {
      // Handle password update
      const validation = passwordUpdateSchema.safeParse(data);
      if (!validation.success) {
        return NextResponse.json(
          {
            success: false,
            message: "Validation failed",
            errors: validation.error.issues,
          },
          { status: 400 }
        );
      }

      const { currentPassword, newPassword } = validation.data;

      // Verify current password
      const adminWithPassword = await AdminModel.findById(
        session.user.id
      ).select("+password");
      const isCurrentPasswordValid = await adminWithPassword?.comparePassword(
        currentPassword
      );

      if (!isCurrentPasswordValid) {
        return NextResponse.json(
          { success: false, message: "Current password is incorrect" },
          { status: 400 }
        );
      }

      // Hash new password
      const salt = await bcrypt.genSalt(12);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      await AdminModel.findByIdAndUpdate(session.user.id, {
        password: hashedPassword,
      });

      return NextResponse.json({
        success: true,
        message: "Password updated successfully",
      });
    } else {
      // Handle profile update
      const validation = profileUpdateSchema.safeParse(data);
      if (!validation.success) {
        return NextResponse.json(
          {
            success: false,
            message: "Validation failed",
            errors: validation.error.issues,
          },
          { status: 400 }
        );
      }

      // Check if email is being changed and if it's already taken
      if (validation.data.email && validation.data.email !== admin.email) {
        const existingAdmin = await AdminModel.findOne({
          email: validation.data.email,
          _id: { $ne: session.user.id },
        });

        if (existingAdmin) {
          return NextResponse.json(
            {
              success: false,
              message: "Email is already taken by another admin",
            },
            { status: 400 }
          );
        }
      }

      // Clean up empty strings
      const updateData = Object.fromEntries(
        Object.entries(validation.data).filter(([_, value]) => value !== "")
      );

      const updatedAdmin = await AdminModel.findByIdAndUpdate(
        session.user.id,
        updateData,
        { new: true, runValidators: true }
      )
        .populate("admin_role", "name")
        .select("-password");

      return NextResponse.json({
        success: true,
        message: "Profile updated successfully",
        data: updatedAdmin,
      });
    }
  } catch (error) {
    console.error("Error updating admin profile:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
