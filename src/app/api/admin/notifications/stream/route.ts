import {
  getNotificationViewer,
  canViewNotification,
} from "@/features/admin/notifications/server/notification-auth";
import { subscribeToNotifications } from "@/features/admin/notifications/server/notification-broker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const encoder = new TextEncoder();

export async function GET(request: Request) {
  const viewer = await getNotificationViewer();
  if (!viewer) return new Response("Unauthorized", { status: 401 });

  let cleanup = () => {};
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      };

      send("connected", { connectedAt: new Date().toISOString() });

      const unsubscribe = await subscribeToNotifications((notification) => {
        if (
          canViewNotification(
            viewer,
            notification.requiredPermission,
            notification.recipientUserIds,
          )
        ) {
          send("notification", notification);
        }
      });

      const heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(": heartbeat\n\n"));
      }, 20_000);

      cleanup = () => {
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // The browser may already have closed the stream.
        }
      };
      request.signal.addEventListener("abort", cleanup, { once: true });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
