import mongoose, { Schema } from "mongoose";
import { IEmployeeRequest } from "../types/employee-request.types";

const employeeRequestSchema = new Schema<IEmployeeRequest>(
  {
    // Submitted by employee
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [100, "Full name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email",
      ],
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      minlength: [11, "Phone number must be at least 11 characters"],
      maxlength: [15, "Phone number cannot exceed 15 characters"],
    },
    dateOfBirth: {
      type: Date,
      required: [true, "Date of birth is required"],
    },
    nationalId: {
      type: String,
      trim: true,
      default: null,
    },
    address: {
      type: String,
      required: [true, "Address is required"],
      trim: true,
      minlength: [10, "Address must be at least 10 characters"],
      maxlength: [500, "Address cannot exceed 500 characters"],
    },
    positionApplied: {
      type: String,
      required: [true, "Position applied is required"],
      trim: true,
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
    },
    expectedJoiningDate: {
      type: Date,
      default: null,
    },
    username: {
      type: String,
      trim: true,
      default: null,
      match: [/^[a-zA-Z0-9_]{3,30}$/, "Username must be 3-30 characters (letters, numbers, underscore only)"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
    },
    image: {
      type: String,
      trim: true,
      default: null,
    },
    cvUrl: {
      type: String,
      required: false,
      trim: true,
      default: null,
    },

    // Status tracking
    status: {
      type: String,
      enum: {
        values: ["pending", "approved", "rejected"],
        message: "Status must be pending, approved, or rejected",
      },
      default: "pending",
    },

    // Assigned by admin during approval
    assignedRole: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      default: null,
    },
    basicSalary: {
      type: Number,
      default: null,
      min: [0, "Basic salary cannot be negative"],
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admins",
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: null,
      maxlength: [500, "Rejection reason cannot exceed 500 characters"],
    },

    // Link to created admin account
    createdAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admins",
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        // Exclude password from JSON output
        delete (ret as any).password;
        if ("__v" in ret) {
          delete (ret as any).__v;
        }
        return ret;
      },
    },
  }
);

// Indexes for better performance
employeeRequestSchema.index({ email: 1 });
employeeRequestSchema.index({ status: 1 });
employeeRequestSchema.index({ createdAt: -1 });

// Static method to check if email already exists in requests or admins
employeeRequestSchema.statics.isEmailTaken = async function (email: string) {
  const existingRequest = await this.findOne({ email: email.toLowerCase() });
  return !!existingRequest;
};

export const EmployeeRequestModel =
  mongoose.models.EmployeeRequest ||
  mongoose.model<IEmployeeRequest>("EmployeeRequest", employeeRequestSchema);
