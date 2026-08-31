/**
 * ═══════════════════════════════════════════════════════════════
 * FOLLOW-UP ALERT MANAGEMENT SCHEMA
 * ═══════════════════════════════════════════════════════════════
 *
 * This schema tracks all notifications and alerts sent by the
 * follow-up system, including:
 * - Birthday follow-up notifications
 * - Daily birthday summary alerts
 * - Employee assignment notifications
 * - System-generated alerts
 *
 * Purpose:
 * - Audit trail for all notifications
 * - Tracking delivery status
 * - Monitoring notification performance
 * - Debugging notification issues
 */

import mongoose, { Schema, Model, Document } from "mongoose";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export type AlertType =
  | "birthday_follow_up"
  | "daily_birthday_summary"
  | "employee_assignment"
  | "follow_up_reminder"
  | "sla_warning"
  | "system_alert";

export type AlertChannel = "in-app" | "email" | "sms" | "webhook";

export type AlertStatus = "pending" | "sent" | "delivered" | "failed" | "retrying";

export interface IAlertRecipient {
  user_id: mongoose.Types.ObjectId;
  user_name: string;
  email?: string;
  phone?: string;
  role: string;
}

export interface IAlert {
  _id: mongoose.Types.ObjectId;
  alert_type: AlertType;
  channel: AlertChannel;
  status: AlertStatus;
  recipient: IAlertRecipient;
  title: string;
  message: string;
  action_url?: string;
  metadata?: {
    follow_up_id?: mongoose.Types.ObjectId;
    customer_id?: mongoose.Types.ObjectId;
    customer_name?: string;
    birthday_date?: Date;
    days_until_birthday?: number;
    job_id?: string;
    [key: string]: any;
  };
  delivery_attempts: number;
  last_attempt_at?: Date;
  sent_at?: Date;
  delivered_at?: Date;
  error_message?: string;
  created_at: Date;
  updated_at: Date;
}

export interface AlertDocument extends IAlert, Document {}

// ═══════════════════════════════════════════════════════════════
// SCHEMA
// ═══════════════════════════════════════════════════════════════

const AlertRecipientSchema = new Schema<IAlertRecipient>(
  {
    user_id: { type: Schema.Types.ObjectId, required: true },
    user_name: { type: String, required: true },
    email: { type: String },
    phone: { type: String },
    role: { type: String, required: true },
  },
  { _id: false }
);

const AlertSchema = new Schema<IAlert>(
  {
    alert_type: {
      type: String,
      enum: [
        "birthday_follow_up",
        "daily_birthday_summary",
        "employee_assignment",
        "follow_up_reminder",
        "sla_warning",
        "system_alert",
      ],
      required: true,
      index: true,
    },
    channel: {
      type: String,
      enum: ["in-app", "email", "sms", "webhook"],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "sent", "delivered", "failed", "retrying"],
      default: "pending",
      required: true,
      index: true,
    },
    recipient: {
      type: AlertRecipientSchema,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    action_url: {
      type: String,
      trim: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    delivery_attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    last_attempt_at: {
      type: Date,
    },
    sent_at: {
      type: Date,
    },
    delivered_at: {
      type: Date,
    },
    error_message: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    collection: "alerts",
  }
);

// ═══════════════════════════════════════════════════════════════
// INDEXES
// ═══════════════════════════════════════════════════════════════

// Compound index for alert type and status queries
AlertSchema.index({ alert_type: 1, status: 1, created_at: -1 });

// Index for recipient queries
AlertSchema.index({ "recipient.user_id": 1, created_at: -1 });

// Index for delivery status monitoring
AlertSchema.index({ status: 1, created_at: -1 });

// Index for failed alerts that need retry
AlertSchema.index({
  status: 1,
  delivery_attempts: 1,
  last_attempt_at: 1,
});

// Index for metadata queries (e.g., by follow_up_id)
AlertSchema.index({ "metadata.follow_up_id": 1 });

// TTL index to auto-delete old delivered alerts (optional)
// Delete alerts older than 90 days that were successfully delivered
AlertSchema.index(
  { created_at: 1 },
  {
    expireAfterSeconds: 90 * 24 * 60 * 60, // 90 days
    partialFilterExpression: {
      status: { $in: ["delivered", "sent"] },
    },
  }
);

// ═══════════════════════════════════════════════════════════════
// METHODS
// ═══════════════════════════════════════════════════════════════

/**
 * Mark alert as sent
 */
AlertSchema.methods.markAsSent = function () {
  this.status = "sent";
  this.sent_at = new Date();
  this.delivery_attempts += 1;
  this.last_attempt_at = new Date();
  return this.save();
};

/**
 * Mark alert as delivered
 */
AlertSchema.methods.markAsDelivered = function () {
  this.status = "delivered";
  this.delivered_at = new Date();
  this.delivery_attempts += 1;
  this.last_attempt_at = new Date();
  return this.save();
};

/**
 * Mark alert as failed
 */
AlertSchema.methods.markAsFailed = function (error: string) {
  this.status = "failed";
  this.error_message = error;
  this.delivery_attempts += 1;
  this.last_attempt_at = new Date();
  return this.save();
};

/**
 * Mark alert for retry
 */
AlertSchema.methods.markForRetry = function () {
  this.status = "retrying";
  this.delivery_attempts += 1;
  this.last_attempt_at = new Date();
  return this.save();
};

/**
 * Increment delivery attempts
 */
AlertSchema.methods.incrementAttempts = function () {
  this.delivery_attempts += 1;
  this.last_attempt_at = new Date();
  return this.save();
};

// ═══════════════════════════════════════════════════════════════
// STATICS
// ═══════════════════════════════════════════════════════════════

/**
 * Get alert statistics
 */
AlertSchema.statics.getStatistics = async function () {
  const stats = await this.aggregate([
    {
      $group: {
        _id: "$alert_type",
        total: { $sum: 1 },
        sent: {
          $sum: {
            $cond: [{ $eq: ["$status", "sent"] }, 1, 0],
          },
        },
        delivered: {
          $sum: {
            $cond: [{ $eq: ["$status", "delivered"] }, 1, 0],
          },
        },
        failed: {
          $sum: {
            $cond: [{ $eq: ["$status", "failed"] }, 1, 0],
          },
        },
        pending: {
          $sum: {
            $cond: [{ $eq: ["$status", "pending"] }, 1, 0],
          },
        },
      },
    },
  ]);

  return stats;
};

/**
 * Get failed alerts for retry
 */
AlertSchema.statics.getFailedAlerts = async function (limit = 50) {
  return this.find({
    status: { $in: ["failed", "retrying"] },
    delivery_attempts: { $lt: 3 }, // Max 3 retry attempts
  })
    .sort({ created_at: 1 })
    .limit(limit)
    .lean();
};

/**
 * Get recent alerts for a user
 */
AlertSchema.statics.getUserAlerts = async function (userId: string, limit = 20) {
  return this.find({
    "recipient.user_id": userId,
  })
    .sort({ created_at: -1 })
    .limit(limit)
    .lean();
};

/**
 * Get alerts for a specific follow-up
 */
AlertSchema.statics.getFollowUpAlerts = async function (followUpId: string) {
  return this.find({
    "metadata.follow_up_id": followUpId,
  })
    .sort({ created_at: -1 })
    .lean();
};

/**
 * Clean up old alerts (called by maintenance job)
 */
AlertSchema.statics.cleanupOldAlerts = async function (daysToKeep = 90) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

  const result = await this.deleteMany({
    status: { $in: ["delivered", "sent"] },
    created_at: { $lt: cutoffDate },
  });

  return { deleted_count: result.deletedCount };
};

// ═══════════════════════════════════════════════════════════════
// MODEL EXPORT
// ═══════════════════════════════════════════════════════════════

export const AlertModel =
  (mongoose.models.Alert as Model<AlertDocument>) ||
  mongoose.model<AlertDocument>("Alert", AlertSchema);

export default AlertModel;
