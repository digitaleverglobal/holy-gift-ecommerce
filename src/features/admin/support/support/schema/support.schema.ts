import mongoose, { type Document, Schema } from "mongoose";
import { ISupport, ISupportModel } from "../types/support.types";

const supportSchema = new Schema<ISupport>(
  {
    ticket_number: {
      type: String,
      required: [true, "Ticket number is required"],
      trim: true,
    },
    support_category: {
      type: Schema.Types.ObjectId,
      ref: "SupportTicketCategory",
      required: [true, "Support category is required"],
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    customer_name: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
      minlength: [2, "Customer name must be at least 2 characters"],
      maxlength: [100, "Customer name cannot exceed 100 characters"],
    },
    customer_number: {
      type: String,
      required: [true, "Customer number is required"],
      trim: true,
      minlength: [10, "Customer number must be at least 10 characters"],
      maxlength: [20, "Customer number cannot exceed 20 characters"],
    },
    customer_email: {
      type: String,
      required: [true, "Customer email is required"],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
    },
    attachments: [
      {
        type: String,
        validate: {
          validator: function (url: string) {
            return /^https?:\/\/.+/.test(url);
          },
          message: "Invalid attachment URL",
        },
      },
    ],
    status: {
      type: String,
      required: [true, "Status is required"],
      enum: {
        values: ["pending", "inprogress", "resolved", "closed"],
        message: "Status must be pending, inprogress, resolved, or closed",
      },
      default: "pending",
    },
    priority: {
      type: String,
      required: [true, "Priority is required"],
      enum: {
        values: ["low", "medium", "high"],
        message: "Priority must be low, medium, or high",
      },
      default: "medium",
    },
    assign_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
    },
    assign_to: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
    },
    completed_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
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

        // Handle populated fields properly
        if (doc.assign_by) {
          if (typeof doc.assign_by === "object" && doc.assign_by._id) {
            const assignBy = doc.assign_by as any;
            ret.assign_by = {
              id: assignBy._id,
              name: assignBy.name || "Unknown",
              email: assignBy.email || "No email",
              role: assignBy.role || "admin",
            };
          } else {
            ret.assign_by = doc.assign_by;
          }
        }

        if (doc.assign_to) {
          if (typeof doc.assign_to === "object" && doc.assign_to._id) {
            const assignTo = doc.assign_to as any;
            ret.assign_to = {
              id: assignTo._id,
              name: assignTo.name || "Unknown",
              email: assignTo.email || "No email",
              role: assignTo.role || "admin",
            };
          } else {
            ret.assign_to = doc.assign_to;
          }
        }

        if (doc.completed_by) {
          if (typeof doc.completed_by === "object" && doc.completed_by._id) {
            const completedBy = doc.completed_by as any;
            ret.completed_by = {
              id: completedBy._id,
              name: completedBy.name || "Unknown",
              email: completedBy.email || "No email",
              role: completedBy.role || "admin",
            };
          } else {
            ret.completed_by = doc.completed_by;
          }
        }

        return ret;
      },
    },
  }
);

// Indexes for better performance
supportSchema.index({ ticket_number: 1 }, { unique: true });
supportSchema.index({ status: 1 });
supportSchema.index({ priority: 1 });
supportSchema.index({ support_category: 1 });
supportSchema.index({ assign_to: 1 });
supportSchema.index({ customer_email: 1 });
supportSchema.index({ created_at: -1 });

// Static methods
supportSchema.statics.findByStatus = function (status: string) {
  return this.find({ status }).populate("support_category");
};

supportSchema.statics.findByPriority = function (priority: string) {
  return this.find({ priority }).populate("support_category");
};

supportSchema.statics.findByCategory = function (categoryId: string) {
  return this.find({ support_category: categoryId }).populate(
    "support_category"
  );
};

supportSchema.statics.findAssignedTo = function (userId: string) {
  return this.find({ assign_to: userId }).populate("support_category");
};

supportSchema.statics.generateTicketNumber = async function () {
  const prefix = "TKT";
  const year = new Date().getFullYear().toString().slice(-2);
  const month = (new Date().getMonth() + 1).toString().padStart(2, "0");

  // Find the latest ticket number for this month
  const latestTicket = await this.findOne({
    ticket_number: { $regex: `^${prefix}${year}${month}` },
  }).sort({ ticket_number: -1 });

  let nextNumber = 1;
  if (latestTicket) {
    const lastNumber = parseInt(latestTicket.ticket_number.slice(-4));
    nextNumber = lastNumber + 1;
  }

  return `${prefix}${year}${month}${nextNumber.toString().padStart(4, "0")}`;
};

export const SupportModel = (mongoose.models.Support ||
  mongoose.model<ISupport, ISupportModel>(
    "Support",
    supportSchema
  )) as ISupportModel;
