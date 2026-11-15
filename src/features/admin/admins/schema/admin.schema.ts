import mongoose, { Schema } from "mongoose";
import bcrypt from "bcryptjs";
import { IAdmin } from "../types/admin.types";

const adminSchema = new Schema<IAdmin>(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        // Endings like .shop or .agency are valid too, not only 2-3 letters
        /^\w+([.+-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/,
        "Please enter a valid email",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters long"],
      select: false, // Don't include password in queries by default
    },
    name: {
      type: String,
      required: false,
      trim: true,
      minlength: [2, "Name must be at least 2 characters long"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },
    address: {
      type: String,
      required: false,
      trim: true,
    },
    image: {
      type: String,
      required: false,
      trim: true,
    },
    phone: {
      type: String,
      required: false,
      trim: true,
      minlength: [11, "Phone number must be at least 11 characters long"],
      maxlength: [15, "Phone number cannot exceed 15 characters"],
    },
    role: {
      type: String,
      enum: {
        values: ["admin", "superadmin", "masteradmin"],
        message: "Role must be either admin, superadmin, or masteradmin",
      },
      default: "admin",
    },
    admin_role: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      required: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
      required: false,
    },
    // Agent incentive fields
    current_agent_type: {
      type: String,
      enum: {
        values: ["CS", "TS", null],
        message: "Agent type must be either CS, TS, or null",
      },
      default: null,
      index: true,
    },
    agent_status: {
      type: String,
      enum: {
        values: ["active", "inactive"],
        message: "Agent status must be either active or inactive",
      },
      default: "inactive",
    },
    basic_salary: {
      type: Number,
      default: 0,
      min: [0, "Basic salary cannot be negative"],
    },
    // Employee ID/code — a unique human identifier assigned when an
    // employee request is approved (or via the employee create/edit pages).
    // Sparse so admins without an ID (e.g. the superadmin) don't conflict.
    employee_id: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete (ret as any).__v;
        delete (ret as any).password;
        return ret;
      },
    },
  },
);

// // Indexes
// adminSchema.index({ email: 1 });
// adminSchema.index({ role: 1 });
// adminSchema.index({ createdAt: -1 });

// Pre-save middleware to hash password
adminSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Instance method to compare password
adminSchema.methods.comparePassword = async function (
  candidatePassword: string,
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Static methods
adminSchema.statics.findByEmail = function (email: string) {
  return this.findOne({ email: email.toLowerCase() });
};

adminSchema.statics.findActiveUsers = function () {
  return this.find({ isActive: true });
};

// Prevent duplicate model compilation
export const AdminModel =
  mongoose.models.Admins || mongoose.model<IAdmin>("Admins", adminSchema);
