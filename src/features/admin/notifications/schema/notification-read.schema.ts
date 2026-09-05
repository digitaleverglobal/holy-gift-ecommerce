import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface INotificationRead extends Document {
  notificationId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  readAt: Date;
}

const notificationReadSchema = new Schema<INotificationRead>(
  {
    notificationId: {
      type: Schema.Types.ObjectId,
      ref: "Notification",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
    },
    readAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
);

notificationReadSchema.index(
  { notificationId: 1, userId: 1 },
  { unique: true },
);
notificationReadSchema.index({ userId: 1, readAt: -1 });

export const NotificationReadModel: Model<INotificationRead> =
  (mongoose.models.NotificationRead as Model<INotificationRead>) ||
  mongoose.model<INotificationRead>(
    "NotificationRead",
    notificationReadSchema,
  );
