import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import {
  profileUpdateSchema,
  passwordUpdateSchema,
} from "@/features/admin/profile/schema/profile.schema";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/database/db";
import { uploadToSpaces, deleteFromSpaces } from "@/lib/uploadToCloud";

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

    await connectToDatabase();

    const admin = await AdminModel.findById(session.user.id);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Admin not found" },
        { status: 404 }
      );
    }

    // Check content type to determine if it's FormData or JSON
    const contentType = request.headers.get("content-type");

    if (contentType?.includes("multipart/form-data")) {
      // Handle profile update with image upload (FormData)
      const formData = await request.formData();
      const imageFile = formData.get("image_file") as File | null;
      const existingImage = (formData.get("existingImage") as string) || "";
      const type = formData.get("type") as string;

      if (type === "profile") {
        // Extract profile fields
        const profileData: any = {
          name: formData.get("name") as string,
          email: formData.get("email") as string,
          phone: (formData.get("phone") as string) || undefined,
          address: (formData.get("address") as string) || undefined,
        };

        // Check if email is being changed and if it's already taken
        if (profileData.email && profileData.email !== admin.email) {
          const existingAdmin = await AdminModel.findOne({
            email: profileData.email,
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

        // Handle image update
        if (imageFile) {
          // Upload new image
          const uploadResult = await uploadToSpaces({
            file: imageFile,
            folderName: "profiles",
          });
          profileData.image = uploadResult.relativePath;

          // Delete old image if it exists
          if (admin.image) {
            try {
              await deleteFromSpaces(admin.image);
            } catch (error) {
              console.warn("Failed to delete old profile image:", error);
            }
          }
        } else if (!existingImage && admin.image) {
          // User removed the image without uploading a new one
          try {
            await deleteFromSpaces(admin.image);
          } catch (error) {
            console.warn("Failed to delete old profile image:", error);
          }
          profileData.image = undefined;
        } else {
          // Keep existing image
          profileData.image = existingImage || undefined;
        }

        // Clean up empty strings
        const updateData = Object.fromEntries(
          Object.entries(profileData).filter(
            ([_, value]) => value !== "" && value !== undefined
          )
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
    }

    // Handle JSON requests (password update or legacy profile update)
    const body = await request.json();
    const { type, ...data } = body;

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

      console.log("=== PASSWORD UPDATE DEBUG ===");
      console.log("Current password received:", currentPassword);
      console.log("New password received:", newPassword);
      console.log("New password length:", newPassword.length);
      console.log("New password chars:", Array.from(newPassword).map(c => c.charCodeAt(0)));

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

      // Update password using .save() to trigger pre-save middleware for hashing
      if (adminWithPassword) {
        console.log("Before save - password:", newPassword);
        adminWithPassword.password = newPassword;
        await adminWithPassword.save();
        console.log("After save - password hash:", adminWithPassword.password);
      }

      return NextResponse.json({
        success: true,
        message: "Password updated successfully",
      });
    } else {
      // Handle profile update (legacy JSON format)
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
