import mongoose, { Schema, Model, Document } from "mongoose";

export interface ITrackingHistory {
  _id?: mongoose.Types.ObjectId;
  order_id: mongoose.Types.ObjectId;
  consignment_id?: number;
  // Couriers other than Steadfast use string consignment IDs (e.g. Pathao).
  courier?: "steadfast" | "pathao";
  courier_consignment_id?: string;
  notification_type: "delivery_status" | "tracking_update";
  status?: string;
  tracking_message: string;
  updated_at: Date;
  webhook_received_at: Date;
  raw_payload?: any; // Store the complete webhook payload for debugging
}

export interface ITrackingHistoryDoc extends ITrackingHistory, Document {
  _id: mongoose.Types.ObjectId;
}

const TrackingHistorySchema = new Schema<ITrackingHistoryDoc>(
  {
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    consignment_id: {
      type: Number,
      index: true,
    },
    courier: {
      type: String,
      enum: ["steadfast", "pathao"],
      default: "steadfast",
    },
    courier_consignment_id: {
      type: String,
      index: true,
    },
    notification_type: {
      type: String,
      enum: ["delivery_status", "tracking_update"],
      required: true,
    },
    status: {
      type: String,
      index: true,
    },
    tracking_message: {
      type: String,
      required: true,
    },
    updated_at: {
      type: Date,
      required: true,
    },
    webhook_received_at: {
      type: Date,
      default: Date.now,
      required: true,
    },
    raw_payload: {
      type: Schema.Types.Mixed, // Store the complete webhook payload
    },
  },
  {
    timestamps: true,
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

// Indexes for better query performance
TrackingHistorySchema.index({ order_id: 1, webhook_received_at: -1 });
TrackingHistorySchema.index({ consignment_id: 1, webhook_received_at: -1 });
TrackingHistorySchema.index({ notification_type: 1, webhook_received_at: -1 });

export const TrackingHistoryModel: Model<ITrackingHistoryDoc> =
  mongoose.models.TrackingHistory ||
  mongoose.model<ITrackingHistoryDoc>("TrackingHistory", TrackingHistorySchema);
