import mongoose, { Schema } from "mongoose";
import { ISupport, ISupportModel } from "../types/support.types";

// Import SupportTicketCategory model to ensure it's registered before populate calls
import "../../supportTicketCategory/schema/supportTicketCategory.schema";

// 🆕 NEW: Sub-schema for communication thread
const communicationSchema = new Schema(
  {
    sent_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
    },
    sender_type: {
      type: String,
      enum: ["admin", "customer"],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    attachments: [
      {
        type: String,
        trim: true,
      },
    ],
    is_internal: {
      type: Boolean,
      default: false, // Internal notes not visible to customers
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

// 🆕 NEW: Sub-schema for reassignment history
const reassignmentHistorySchema = new Schema(
  {
    from: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: false, // Not required for team assignments
    },
    to: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: false, // Not required for team assignments
    },
    from_team: {
      type: Schema.Types.ObjectId,
      ref: "ComplaintTeam",
      required: false,
    },
    to_team: {
      type: Schema.Types.ObjectId,
      ref: "ComplaintTeam",
      required: false,
    },
    reassigned_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
    },
    reassigned_at: {
      type: Date,
      default: Date.now,
    },
    reason: {
      type: String,
      required: false, // Made optional for flexibility
      trim: true,
    },
  },
  { _id: false },
);

// 🆕 NEW: Sub-schema for escalation history
const escalationHistorySchema = new Schema(
  {
    escalated_at: {
      type: Date,
      default: Date.now,
    },
    from_level: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
    },
    to_level: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
    },
    escalated_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
    },
    escalated_to: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
    },
    escalated_to_name: {
      type: String,
      required: true,
      trim: true,
    },
    escalation_chain: {
      type: Schema.Types.ObjectId,
      ref: "EscalationChain",
      required: false,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    notified: {
      type: Boolean,
      default: false,
    },
    sla_hours_remaining: {
      type: Number,
      required: false,
    },
  },
  { _id: false },
);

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
      minlength: [1, "Title must be at least 1 character"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    customer_name: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
      minlength: [1, "Customer name must be at least 1 character"],
      maxlength: [100, "Customer name cannot exceed 100 characters"],
    },
    customer_number: {
      type: String,
      required: [true, "Customer number is required"],
      trim: true,
      minlength: [1, "Customer number must be at least 1 character"],
      maxlength: [20, "Customer number cannot exceed 20 characters"],
    },
    customer_email: {
      type: String,
      required: false,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: false,
      index: true,
    },
    order_invoice_id: {
      type: String,
      required: false,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [1, "Description must be at least 1 character"],
    },
    attachments: [
      {
        type: String,
        trim: true,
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

    // ═══════════════════════════════════════════════════════════════
    // 🆕 NEW: FCR & COMPLAINT SYSTEM FIELDS
    // ═══════════════════════════════════════════════════════════════

    // Ticket type: distinguishes FCR (quick resolution) from Complaint (complex)
    ticket_type: {
      type: String,
      enum: {
        values: ["fcr", "complaint"],
        message: "Ticket type must be fcr or complaint",
      },
      default: "fcr", // Default to fcr for backward compatibility
      required: true,
    },

    // FCR-specific fields (for quick resolution tickets)
    fcr_resolved_at: {
      type: Date,
    },
    fcr_resolved_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
    },
    fcr_resolution_notes: {
      type: String,
      trim: true,
      maxlength: [1000, "Resolution notes cannot exceed 1000 characters"],
    },

    // Complaint-specific fields (for complex complaint tickets)
    complaint_team: {
      type: Schema.Types.ObjectId,
      ref: "ComplaintTeam", // Will create this model
    },
    sla_deadline: {
      type: Date,
      index: true, // Index for SLA monitoring queries
    },
    sla_priority: {
      type: String,
      enum: {
        values: ["critical", "urgent", "normal"],
        message: "SLA priority must be critical, urgent, or normal",
      },
    },
    escalation_level: {
      type: Number,
      default: 0,
      min: [0, "Escalation level cannot be negative"],
      max: [3, "Maximum escalation level is 3"],
      index: true,
    },

    // Reassignment history tracking
    reassignment_history: {
      type: [reassignmentHistorySchema],
      default: [],
    },

    // 🆕 NEW: Escalation history tracking
    escalation_history: {
      type: [escalationHistorySchema],
      default: [],
    },

    // SLA tracking fields
    sla_response_deadline: {
      type: Date, // Deadline for first response (separate from resolution deadline)
      index: true,
    },
    sla_breach_at: {
      type: Date, // When SLA was breached
    },
    sla_warning_sent: {
      type: Boolean, // Legacy field - kept for backward compatibility
      default: false,
    },
    sla_warning_first_sent: {
      type: Boolean, // First warning (50% threshold) sent
      default: false,
    },
    sla_warning_second_sent: {
      type: Boolean, // Second warning (75% threshold) sent
      default: false,
    },
    sla_warning_critical_sent: {
      type: Boolean, // Critical warning (90% threshold) sent
      default: false,
    },
    sla_breach_notified: {
      type: Boolean, // SLA breach notification sent
      default: false,
    },
    sla_warning_level: {
      type: Number, // Legacy field - kept for backward compatibility
      default: 0, // 0 = none, 1 = 50%, 2 = 75%, 3 = 90%
      min: 0,
      max: 3,
    },

    // Resolution tracking
    first_response_at: {
      type: Date,
    },
    resolution_started_at: {
      type: Date,
    },
    customer_satisfied: {
      type: Boolean,
      default: null, // null = not asked yet
    },
    customer_feedback: {
      type: String,
      trim: true,
      maxlength: [500, "Feedback cannot exceed 500 characters"],
    },

    // Communication thread (conversational history)
    communications: {
      type: [communicationSchema],
      default: [],
    },

    // ═══════════════════════════════════════════════════════════════
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      transform: function (doc: any, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        if (ret.__v !== undefined) {
          delete ret.__v;
        }

        // Handle populated fields properly
        if (doc.assign_by) {
          if (typeof doc.assign_by === "object" && doc.assign_by._id) {
            const assignBy = doc.assign_by;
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
            const assignTo = doc.assign_to;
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
            const completedBy = doc.completed_by;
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

        // Handle complaint_team population
        if (
          doc.complaint_team &&
          typeof doc.complaint_team === "object" &&
          doc.complaint_team._id
        ) {
          ret.complaint_team = {
            id: doc.complaint_team._id,
            team_name: doc.complaint_team.team_name || "Unknown Team",
            team_code: doc.complaint_team.team_code,
          };
        }

        return ret;
      },
    },
  },
);

// ═══════════════════════════════════════════════════════════════
// INDEXES for performance optimization
// ═══════════════════════════════════════════════════════════════

// Existing indexes
supportSchema.index({ ticket_number: 1 }, { unique: true });
supportSchema.index({ status: 1 });
supportSchema.index({ priority: 1 });
supportSchema.index({ support_category: 1 });
supportSchema.index({ assign_to: 1 });
supportSchema.index({ customer_email: 1 });
supportSchema.index({ created_at: -1 });

// 🆕 NEW: Indexes for complaint system functionality
supportSchema.index({ ticket_type: 1, status: 1 }); // Filter FCR vs Complaint
supportSchema.index({ complaint_team: 1, status: 1 }); // Team workload
supportSchema.index({ sla_deadline: 1, status: 1 }); // SLA monitoring
supportSchema.index({ escalation_level: 1 }); // Escalation tracking
supportSchema.index({ customer_number: 1, ticket_type: 1 }); // Customer history
supportSchema.index({ "communications.created_at": -1 }); // Communication timeline

// ═══════════════════════════════════════════════════════════════
// STATIC METHODS
// ═══════════════════════════════════════════════════════════════

// Existing methods
supportSchema.statics.findByStatus = function (status: string) {
  return this.find({ status }).populate("support_category");
};

supportSchema.statics.findByPriority = function (priority: string) {
  return this.find({ priority }).populate("support_category");
};

supportSchema.statics.findByCategory = function (categoryId: string) {
  return this.find({ support_category: categoryId }).populate(
    "support_category",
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

// 🆕 NEW: Additional query methods for complaint system

// Find tickets by type (FCR or Complaint)
supportSchema.statics.findByTicketType = function (
  ticketType: "fcr" | "complaint",
) {
  return this.find({ ticket_type: ticketType })
    .populate("support_category")
    .populate("assign_to")
    .populate("complaint_team")
    .sort({ created_at: -1 });
};

// Find complaints assigned to a specific team
supportSchema.statics.findByComplaintTeam = function (teamId: string) {
  return this.find({
    ticket_type: "complaint",
    complaint_team: teamId,
  })
    .populate("support_category")
    .populate("assign_to")
    .sort({ created_at: -1 });
};

// Find tickets with breached SLA
supportSchema.statics.findSLABreached = function () {
  const now = new Date();
  return this.find({
    ticket_type: "complaint",
    status: { $in: ["pending", "inprogress"] },
    sla_deadline: { $lt: now },
    sla_breach_at: null, // Not yet marked as breached
  })
    .populate("support_category")
    .populate("assign_to")
    .populate("complaint_team");
};

// Find tickets approaching SLA deadline (within warning threshold)
supportSchema.statics.findSLAWarning = function (warningHours: number = 4) {
  const now = new Date();
  const warningThreshold = new Date(
    now.getTime() + warningHours * 60 * 60 * 1000,
  );

  return this.find({
    ticket_type: "complaint",
    status: { $in: ["pending", "inprogress"] },
    sla_deadline: {
      $gte: now,
      $lte: warningThreshold,
    },
    sla_warning_sent: false,
  })
    .populate("support_category")
    .populate("assign_to")
    .populate("complaint_team");
};

// Find all tickets for a customer (by phone number)
supportSchema.statics.findByCustomerNumber = function (phone: string) {
  return this.find({ customer_number: phone })
    .populate("support_category")
    .populate("assign_to")
    .populate("complaint_team")
    .sort({ created_at: -1 });
};

// Find escalated tickets
supportSchema.statics.findEscalated = function () {
  return this.find({
    ticket_type: "complaint",
    escalation_level: { $gt: 0 },
    status: { $in: ["pending", "inprogress"] },
  })
    .populate("support_category")
    .populate("assign_to")
    .populate("complaint_team")
    .sort({ escalation_level: -1, created_at: -1 });
};

// ═══════════════════════════════════════════════════════════════
// PRE-SAVE HOOKS
// ═══════════════════════════════════════════════════════════════

// Auto-set SLA deadline based on priority when creating a complaint
supportSchema.pre("save", function (next) {
  // Only set SLA deadline on document creation (not updates)
  if (this.isNew && this.ticket_type === "complaint" && !this.sla_deadline) {
    const now = new Date();

    // Default SLA hours based on priority
    let slaHours = 72; // Default for normal
    if (this.sla_priority === "critical") {
      slaHours = 4; // 4 hours for critical
    } else if (this.sla_priority === "urgent") {
      slaHours = 24; // 24 hours for urgent
    }

    this.sla_deadline = new Date(now.getTime() + slaHours * 60 * 60 * 1000);
  }

  next();
});

// Export the model
export const SupportModel = (mongoose.models.Support ||
  mongoose.model<ISupport, ISupportModel>(
    "Support",
    supportSchema,
  )) as ISupportModel;
