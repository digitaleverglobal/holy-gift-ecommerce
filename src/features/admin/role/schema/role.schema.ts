import mongoose, { type Document, Schema } from "mongoose";
import { IRole } from "../types/role.types";

const roleSchema = new Schema<IRole>(
  {
    role_name: {
      type: String,
      required: [true, "Role name is required"],
      unique: true,
      trim: true,
      minlength: [2, "Role name must be at least 2 characters"],
      maxlength: [50, "Role name cannot exceed 50 characters"],
    },
    permissions: [
      {
        type: Schema.Types.ObjectId,
        ref: "Permission",
        required: false,
      },
    ],
    slug: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-z0-9-]+$/,
        "Slug must contain only lowercase letters, numbers, and hyphens",
      ],
      minlength: [2, "Slug must be at least 2 characters"],
      maxlength: [50, "Slug cannot exceed 50 characters"],
    },
    status: {
      type: String,
      enum: {
        values: ["active", "inactive"],
        message: "Status must be either 'active' or 'inactive'",
      },
      default: "active",
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      transform: function (doc, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        if (ret.__v !== undefined) {
          delete ret.__v;
        }
        return ret;
      },
    },
  }
);

// Pre-save middleware to auto-generate slug from role_name
roleSchema.pre("save", async function (next) {
  if (this.isModified("role_name") || this.isNew) {
    let baseSlug = this.role_name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "") // Remove special characters
      .replace(/\s+/g, "-") // Replace spaces with hyphens
      .replace(/-+/g, "-") // Replace multiple hyphens with single hyphen
      .replace(/^-+|-+$/g, ""); // Remove leading/trailing hyphens

    this.slug = baseSlug;
  }
  next();
});

// Indexes for better performance
// roleSchema.index({ role_name: 1 });
// roleSchema.index({ status: 1 });
// roleSchema.index({ created_at: -1 });

// Static methods
roleSchema.statics.findByRoleName = function (roleName: string) {
  return this.findOne({ role_name: roleName.toLowerCase() });
};

roleSchema.statics.findActiveRoles = function () {
  return this.find({ status: "active" }).populate("permissions");
};

export const RoleModel =
  mongoose.models.Role || mongoose.model<IRole>("Role", roleSchema);
