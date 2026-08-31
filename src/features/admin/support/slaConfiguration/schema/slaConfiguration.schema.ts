import mongoose, { Schema } from "mongoose";
import {
  ISLAConfiguration,
  ISLAConfigurationModel,
  SLAPriorityLevel,
} from "../types/slaConfiguration.types";

// Sub-schema for SLA rules
const slaRuleSchema = new Schema({
  complaint_category: {
    type: Schema.Types.ObjectId,
    ref: "SupportTicketCategory",
    required: true,
  },
  priority: {
    type: String,
    enum: {
      values: ["critical", "urgent", "normal"],
      message: "Priority must be critical, urgent, or normal",
    },
    required: true,
  },
  response_time_hours: {
    type: Number,
    required: true,
    min: [0.5, "Response time must be at least 0.5 hours"],
    max: [168, "Response time cannot exceed 168 hours (7 days)"],
  },
  resolution_time_hours: {
    type: Number,
    required: true,
    min: [1, "Resolution time must be at least 1 hour"],
    max: [720, "Resolution time cannot exceed 720 hours (30 days)"],
  },
  working_hours_only: {
    type: Boolean,
    default: false,
  },
  description: {
    type: String,
    trim: true,
    maxlength: [200, "Description cannot exceed 200 characters"],
  },
}, { _id: false });

// Sub-schema for escalation rules
const escalationRuleSchema = new Schema({
  condition: {
    type: String,
    required: true,
    enum: {
      values: ["overdue", "customer_escalation", "high_priority", "sla_warning"],
      message: "Invalid escalation condition",
    },
  },
  escalate_to: {
    type: String,
    required: true,
    enum: {
      values: ["team_lead", "manager", "director"],
      message: "Invalid escalation target",
    },
  },
  auto_escalate: {
    type: Boolean,
    default: false,
  },
  notify_recipients: {
    type: [String], // Array of email addresses or admin IDs
    default: [],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [200, "Description cannot exceed 200 characters"],
  },
}, { _id: false });

const slaConfigurationSchema = new Schema<ISLAConfiguration>(
  {
    name: {
      type: String,
      required: [true, "Configuration name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    is_default: {
      type: Boolean,
      default: false,
    },
    is_active: {
      type: Boolean,
      default: true,
    },

    // SLA Rules
    sla_rules: {
      type: [slaRuleSchema],
      default: [],
    },

    // Escalation Rules
    escalation_rules: {
      type: [escalationRuleSchema],
      default: [],
    },

    // Working Hours Configuration
    working_hours: {
      start: {
        type: String,
        default: "09:00",
        match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format, use HH:mm"],
      },
      end: {
        type: String,
        default: "18:00",
        match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format, use HH:mm"],
      },
      working_days: {
        type: [Number],
        default: [1, 2, 3, 4, 5, 6], // Monday to Saturday (0 = Sunday)
        validate: {
          validator: function (days: number[]) {
            return days.every((d) => d >= 0 && d <= 6);
          },
          message: "Working days must be between 0 (Sunday) and 6 (Saturday)",
        },
      },
      timezone: {
        type: String,
        default: "Asia/Dhaka",
      },
    },

    // Warning Thresholds
    warning_thresholds: {
      first_warning: {
        type: Number,
        default: 50,
        min: [10, "First warning threshold must be at least 10%"],
        max: [100, "First warning threshold cannot exceed 100%"],
      },
      second_warning: {
        type: Number,
        default: 75,
        min: [10, "Second warning threshold must be at least 10%"],
        max: [100, "Second warning threshold cannot exceed 100%"],
      },
      critical_warning: {
        type: Number,
        default: 90,
        min: [10, "Critical warning threshold must be at least 10%"],
        max: [100, "Critical warning threshold cannot exceed 100%"],
      },
    },

    // Metadata
    created_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
    },
    updated_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
    },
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

        // Transform sla_rules to include category details
        if (doc.sla_rules && Array.isArray(doc.sla_rules)) {
          ret.sla_rules = doc.sla_rules.map((rule: any) => {
            if (rule.complaint_category && typeof rule.complaint_category === "object" && rule.complaint_category._id) {
              return {
                ...rule,
                complaint_category: {
                  id: rule.complaint_category._id,
                  category_name: rule.complaint_category.category_name || rule.complaint_category.name || "Unknown",
                },
              };
            }
            return rule;
          });
        }

        return ret;
      },
    },
  }
);

// ═══════════════════════════════════════════════════════════════
// INDEXES
// ═══════════════════════════════════════════════════════════════

slaConfigurationSchema.index({ is_default: 1 });
slaConfigurationSchema.index({ is_active: 1 });
slaConfigurationSchema.index({ created_at: -1 });

// Compound index for SLA rule lookups
slaConfigurationSchema.index({ is_active: 1, "sla_rules.complaint_category": 1, "sla_rules.priority": 1 });

// ═══════════════════════════════════════════════════════════════
// STATIC METHODS
// ═══════════════════════════════════════════════════════════════

// Find default SLA configuration
slaConfigurationSchema.statics.findDefault = async function () {
  return await this.findOne({ is_default: true, is_active: true });
};

// Find all active SLA configurations
slaConfigurationSchema.statics.findActive = function () {
  return this.find({ is_active: true }).sort({ is_default: -1, name: 1 });
};

// Find SLA configuration by category and priority
slaConfigurationSchema.statics.findByCategory = async function (
  categoryId: string,
  priority: SLAPriorityLevel
) {
  const config = await this.findOne({
    is_active: true,
    sla_rules: {
      $elemMatch: {
        complaint_category: categoryId,
        priority: priority,
      },
    },
  });

  return config;
};

// Calculate deadline based on SLA rules
slaConfigurationSchema.statics.calculateDeadline = async function (
  categoryId: string,
  priority: SLAPriorityLevel,
  startDate: Date = new Date()
) {
  const config = await this.findOne({
    is_active: true,
    sla_rules: {
      $elemMatch: {
        complaint_category: categoryId,
        priority: priority,
      },
    },
  });

  if (!config) {
    // Return default deadline (72 hours) if no SLA rule found
    return new Date(startDate.getTime() + 72 * 60 * 60 * 1000);
  }

  // Find matching SLA rule
  const slaRule = config.sla_rules.find(
    (rule: any) =>
      rule.complaint_category.toString() === categoryId &&
      rule.priority === priority
  );

  if (!slaRule) {
    return new Date(startDate.getTime() + 72 * 60 * 60 * 1000);
  }

  // Calculate deadline
  const resolutionHours = slaRule.resolution_time_hours;
  let deadline = new Date(startDate);

  if (slaRule.working_hours_only) {
    // Calculate business hours only
    const workingDays = config.working_hours.working_days;
    const [startHour, startMin] = config.working_hours.start.split(":").map(Number);
    const [endHour, endMin] = config.working_hours.end.split(":").map(Number);

    const msPerHour = 60 * 60 * 1000;
    const workingMsPerDay = (endHour * 60 + endMin - startHour * 60 - startMin) * 60 * 1000;
    const totalMsNeeded = resolutionHours * msPerHour;

    let msRemaining = totalMsNeeded;
    let currentDate = new Date(startDate);

    while (msRemaining > 0) {
      currentDate.setMilliseconds(currentDate.getMilliseconds() + 1); // Move to next moment

      const dayOfWeek = currentDate.getDay();
      const hours = currentDate.getHours();
      const minutes = currentDate.getMinutes();
      const currentMs = (hours * 60 + minutes) * 60 * 1000;
      const startMs = (startHour * 60 + startMin) * 60 * 1000;
      const endMs = (endHour * 60 + endMin) * 60 * 1000;

      // Check if current time is within working hours and working day
      if (workingDays.includes(dayOfWeek) && currentMs >= startMs && currentMs < endMs) {
        msRemaining -= msPerHour;
      }

      if (msRemaining <= 0) {
        deadline = new Date(currentDate);
        break;
      }
    }
  } else {
    // Simple hour addition (24/7)
    deadline = new Date(startDate.getTime() + resolutionHours * 60 * 60 * 1000);
  }

  return deadline;
};

// ═══════════════════════════════════════════════════════════════
// PRE-SAVE HOOKS
// ═══════════════════════════════════════════════════════════════

// Ensure only one default configuration exists
slaConfigurationSchema.pre("save", async function (next) {
  if (this.is_default && this.is_active) {
    // Type-safe access to the model
    const Model = this.constructor as typeof SLAConfigurationModel;
    const existingDefault = await Model.findOne({
      is_default: true,
      is_active: true,
      _id: { $ne: this._id },
    });

    if (existingDefault) {
      existingDefault.is_default = false;
      await existingDefault.save();
    }
  }

  next();
});

// Validate warning thresholds are in ascending order
slaConfigurationSchema.pre("save", function (next) {
  const { first_warning, second_warning, critical_warning } = this.warning_thresholds;

  if (first_warning >= second_warning) {
    return next(new Error("First warning threshold must be less than second warning"));
  }

  if (second_warning >= critical_warning) {
    return next(new Error("Second warning threshold must be less than critical warning"));
  }

  next();
});

// ═══════════════════════════════════════════════════════════════
// EXPORT
// ═══════════════════════════════════════════════════════════════

export const SLAConfigurationModel =
  mongoose.models.SLAConfiguration ||
  mongoose.model<ISLAConfiguration, ISLAConfigurationModel>(
    "SLAConfiguration",
    slaConfigurationSchema
  );
