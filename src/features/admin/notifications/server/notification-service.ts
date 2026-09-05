import mongoose from "mongoose";
import { connectToDatabase } from "@/database/db";
import { NotificationModel } from "../schema/notification.schema";
import { NotificationReadModel } from "../schema/notification-read.schema";
import type {
  AdminNotification,
  NotificationListPayload,
} from "../types/notification.types";
import type { NotificationViewer } from "./notification-auth";
import { publishNotification } from "./notification-broker";

interface CreateNotificationInput {
  type: string;
  title: string;
  message: string;
  link?: string;
  requiredPermission?: string;
  recipientUserIds?: Array<string | mongoose.Types.ObjectId>;
  entityType?: string;
  entityId?: string | mongoose.Types.ObjectId;
  metadata?: Record<string, unknown>;
  expiresAt?: Date;
}

function serializeNotification(
  notification: Record<string, any>,
  readAt: Date | string | null = null,
): AdminNotification {
  return {
    _id: String(notification._id),
    type: notification.type,
    title: notification.title,
    message: notification.message,
    link: notification.link,
    requiredPermission: notification.requiredPermission,
    recipientUserIds: notification.recipientUserIds?.map(String),
    entityType: notification.entityType,
    entityId: notification.entityId ? String(notification.entityId) : undefined,
    metadata: notification.metadata,
    createdAt: new Date(notification.createdAt).toISOString(),
    readAt: readAt ? new Date(readAt).toISOString() : null,
  };
}

function visibilityFilter(viewer: NotificationViewer) {
  const audienceFilter = {
    $or: [
      { recipientUserIds: { $exists: false } },
      { recipientUserIds: { $size: 0 } },
      { recipientUserIds: viewer.userId },
    ],
  };

  if (viewer.canSeeAll) return audienceFilter;
  return {
    $and: [
      audienceFilter,
      {
        $or: [
          { requiredPermission: { $exists: false } },
          { requiredPermission: null },
          { requiredPermission: { $in: viewer.permissions } },
        ],
      },
    ],
  };
}

export async function createNotification(input: CreateNotificationInput) {
  await connectToDatabase();
  const document = await NotificationModel.create(input);
  const notification = serializeNotification(document.toObject());

  // Delivery is best-effort. MongoDB remains the source of truth if this fails.
  await publishNotification(notification).catch((error) =>
    console.error("Live notification delivery failed", error),
  );
  return notification;
}

export async function listNotifications(
  viewer: NotificationViewer,
  limit = 20,
): Promise<NotificationListPayload> {
  await connectToDatabase();
  const filter = {
    $and: [
      visibilityFilter(viewer),
      {
        $or: [
          { expiresAt: { $exists: false } },
          { expiresAt: null },
          { expiresAt: { $gt: new Date() } },
        ],
      },
    ],
  };

  const documents = await NotificationModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  const ids = documents.map((document) => document._id);
  const reads = await NotificationReadModel.find({
    userId: viewer.userId,
    notificationId: { $in: ids },
  }).lean();
  const readMap = new Map(
    reads.map((read) => [String(read.notificationId), read.readAt]),
  );

  const unreadCount = await NotificationModel.countDocuments({
    ...filter,
    _id: {
      $nin: await NotificationReadModel.distinct("notificationId", {
        userId: viewer.userId,
      }),
    },
  });

  return {
    notifications: documents.map((document) =>
      serializeNotification(
        document as Record<string, any>,
        readMap.get(String(document._id)) || null,
      ),
    ),
    unreadCount,
  };
}

export async function markNotificationRead(
  viewer: NotificationViewer,
  notificationId: string,
) {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) return false;
  await connectToDatabase();
  const notification = await NotificationModel.findOne({
    _id: notificationId,
    ...visibilityFilter(viewer),
  }).select("_id");
  if (!notification) return false;

  await NotificationReadModel.updateOne(
    { notificationId, userId: viewer.userId },
    { $setOnInsert: { readAt: new Date() } },
    { upsert: true },
  );
  return true;
}

export async function markAllNotificationsRead(viewer: NotificationViewer) {
  await connectToDatabase();
  const unreadIds = await NotificationModel.distinct("_id", {
    ...visibilityFilter(viewer),
    _id: {
      $nin: await NotificationReadModel.distinct("notificationId", {
        userId: viewer.userId,
      }),
    },
  });

  if (unreadIds.length) {
    await NotificationReadModel.bulkWrite(
      unreadIds.map((notificationId) => ({
        updateOne: {
          filter: { notificationId, userId: viewer.userId },
          update: { $setOnInsert: { readAt: new Date() } },
          upsert: true,
        },
      })),
    );
  }
  return unreadIds.length;
}
