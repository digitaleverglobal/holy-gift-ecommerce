"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type {
  AdminNotification,
  NotificationListPayload,
} from "../types/notification.types";

function relativeTime(value: string) {
  const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function NotificationBell() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/notifications?limit=30", {
        cache: "no-store",
      });
      if (!response.ok) return;
      const body = (await response.json()) as {
        success: boolean;
        data?: NotificationListPayload;
      };
      if (body.success && body.data) {
        setNotifications(body.data.notifications);
        setUnreadCount(body.data.unreadCount);
      }
    } catch (error) {
      console.error("Unable to load notifications", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
    const source = new EventSource("/api/admin/notifications/stream");
    source.addEventListener("notification", (event) => {
      const notification = JSON.parse(
        (event as MessageEvent).data,
      ) as AdminNotification;
      setNotifications((current) =>
        [
          notification,
          ...current.filter((item) => item._id !== notification._id),
        ].slice(0, 30),
      );
      setUnreadCount((count) => count + 1);
      window.dispatchEvent(
        new CustomEvent("admin-notification", { detail: notification }),
      );
    });
    source.onerror = () => {
      // EventSource reconnects automatically. Syncing from MongoDB prevents gaps.
      void loadNotifications();
    };
    return () => source.close();
  }, [loadNotifications]);

  const openNotification = async (notification: AdminNotification) => {
    if (!notification.readAt) {
      setNotifications((current) =>
        current.map((item) =>
          item._id === notification._id
            ? { ...item, readAt: new Date().toISOString() }
            : item,
        ),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      void fetch(`/api/admin/notifications/${notification._id}/read`, {
        method: "PATCH",
      }).catch(() => loadNotifications());
    }
    if (notification.link) router.push(notification.link);
  };

  const markAllRead = async () => {
    const readAt = new Date().toISOString();
    setNotifications((current) =>
      current.map((item) => ({ ...item, readAt: item.readAt || readAt })),
    );
    setUnreadCount(0);
    try {
      const response = await fetch("/api/admin/notifications/read-all", {
        method: "POST",
      });
      if (!response.ok) await loadNotifications();
    } catch {
      await loadNotifications();
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-9 w-9 text-white/80 hover:bg-white/20 hover:text-white"
          aria-label={`${unreadCount} unread notifications`}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-[#212222]">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(92vw,380px)] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <h3 className="font-semibold">Notifications</h3>
            <p className="text-xs text-muted-foreground">
              {unreadCount} unread
            </p>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllRead}
              className="gap-1 text-xs"
            >
              <CheckCheck className="h-4 w-4" /> Mark all read
            </Button>
          )}
        </div>
        <ScrollArea className="h-[420px]">
          {loading ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Loading...
            </p>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                No notifications yet
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((notification) => (
                <button
                  key={notification._id}
                  type="button"
                  onClick={() => openNotification(notification)}
                  className={cn(
                    "w-full px-4 py-3 text-left transition-colors hover:bg-muted/70",
                    !notification.readAt && "bg-blue-50/80",
                  )}
                >
                  <div className="flex gap-3">
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        notification.readAt ? "bg-transparent" : "bg-blue-600",
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {notification.title}
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {notification.message}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {relativeTime(notification.createdAt)}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
