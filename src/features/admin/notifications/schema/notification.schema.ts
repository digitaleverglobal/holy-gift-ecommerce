import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface INotification extends Document {
  type: string;
  title: string;
  message: string;
  link?: string;
  requiredPermission?: string;
  recipientUserIds?: mongoose.Types.ObjectId[];
  entityType?: string;
  entityId?: mongoose.Types.ObjectId;
  metadata?: Record<string, unknown>;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    type: { type: String, required: true, trim: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    link: { type: String, trim: true },
    requiredPermission: { type: String, trim: true, index: true },
    recipientUserIds: [{ type: Schema.Types.ObjectId, ref: "Admin" }],
    entityType: { type: String, trim: true },
    entityId: { type: Schema.Types.ObjectId },
    metadata: { type: Schema.Types.Mixed },
    expiresAt: { type: Date },
  },
  { timestamps: true },
);

notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ recipientUserIds: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const NotificationModel: Model<INotification> =
  (mongoose.models.Notification as Model<INotification>) ||
  mongoose.model<INotification>("Notification", notificationSchema);
