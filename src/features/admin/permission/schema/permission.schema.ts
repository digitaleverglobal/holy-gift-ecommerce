import mongoose, { type Document, Schema } from "mongoose";
import { IPermission } from "../types/permissions.types";

const permissionSchema = new Schema<IPermission>(
  {
    feature_name: {
      type: String,
      required: [true, "Feature name is required"],
      trim: true,
      minlength: [2, "Feature name must be at least 2 characters"],
      maxlength: [50, "Feature name cannot exceed 50 characters"],
    },
    permission_code: {
      type: String,
      required: [true, "Permission code is required"],
      unique: true,
      trim: true,
      uppercase: true,
      match: [
        /^[A-Z_]+$/,
        "Permission code must contain only uppercase letters and underscores",
      ],
    },
    permission: {
      type: String,
      required: [true, "Permission is required"],
      trim: true,
      minlength: [2, "Permission must be at least 2 characters"],
      maxlength: [100, "Permission cannot exceed 100 characters"],
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      transform: function (doc, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes for better performance
// permissionSchema.index({ feature_name: 1 });
// permissionSchema.index({ permission_code: 1 });
// permissionSchema.index({ created_at: -1 });

// Static methods
permissionSchema.statics.findByFeature = function (featureName: string) {
  return this.find({ feature_name: featureName });
};

permissionSchema.statics.findByCode = function (permissionCode: string) {
  return this.findOne({ permission_code: permissionCode.toUpperCase() });
};

export const PermissionModel =
  mongoose.models.Permission ||
  mongoose.model<IPermission>("Permission", permissionSchema);
