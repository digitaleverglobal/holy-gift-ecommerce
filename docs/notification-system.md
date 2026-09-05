# Centralized admin notification system

This system separates **storage** from **live delivery**. That separation is the
most important idea to reuse in other projects.

## Event flow

1. A business action succeeds, such as creating an employee request.
2. The application saves a `Notification` in MongoDB.
3. It publishes the serialized notification on a Redis Pub/Sub channel.
4. Each running application instance receives that Redis message.
5. An authenticated SSE route filters the event using the viewer's permissions.
6. The browser receives the event, updates the bell, and refreshes an open
   employee-request list.

MongoDB is the source of truth. Redis and SSE are delivery accelerators.

## Why each part exists

### MongoDB: durability

SSE does not store events. If an administrator is offline, their browser cannot
receive an SSE event. MongoDB lets the UI load missed notifications after login,
refresh, reconnection, or deployment.

`NotificationRead` is a separate collection instead of a growing `readBy` array
inside every notification. It creates one receipt per user and notification and
keeps notification documents from growing without a bound.

### Redis Pub/Sub: communication between server instances

An in-memory event emitter only reaches browsers connected to the same Node.js
process. Production platforms commonly run several processes or serverless
instances. Redis gives those processes a shared live channel.

Redis Pub/Sub is not durable: messages are lost when nobody is subscribed. That
is acceptable here because MongoDB provides recovery. If every event must be
processed exactly later, use Redis Streams, BullMQ, Kafka, or a transactional
outbox rather than Pub/Sub alone.

The implementation falls back to local in-process delivery when `REDIS_URL` is
not configured. This is useful in development, but it is not sufficient for a
multi-instance production deployment.

### SSE: server-to-browser transport

`EventSource` maintains one HTTP response and lets the server send events over
it. It is a good match because notifications travel mainly in one direction:
server to browser. The browser automatically reconnects when the connection is
closed.

SSE is simpler than WebSocket when the browser does not need to continuously
send messages over the same connection. Normal `fetch` requests still handle
actions such as marking a notification as read.

## Permission model

Notifications contain a `requiredPermission`, not a hard-coded role name. The
employee event uses `EMPLOYEE_REQUEST_VIEW`. Superadmin/masteradmin users can see
all events; other users receive and query only notifications allowed by their
current role permissions.

Authorization is enforced on the server for both history and SSE. Hiding a bell
item in React would not be security because a user can call an API directly.

## Reliability behavior

- The employee request remains successful if notification creation fails.
- A notification remains available if Redis publishing or SSE delivery fails.
- The browser reloads history from MongoDB when SSE reconnects.
- SSE sends heartbeat comments to stop proxies from treating an idle stream as
  abandoned.
- The stream has a finite server duration. `EventSource` reconnects, which works
  better with serverless platforms than assuming a connection lives forever.

For stronger atomic guarantees, add a MongoDB transaction or transactional
outbox so the employee request and its notification intent are committed in one
operation.

## Barriers and tradeoffs

- Serverless hosts may limit streaming duration or buffer responses. Verify SSE
  support and function limits for the production host.
- Every open browser uses a long-lived HTTP connection.
- Redis adds infrastructure, monitoring, credentials, and cost.
- Permissions are calculated when an SSE connection opens. After changing a
  role, reconnect the stream (normally a page refresh) to apply it immediately.
- Very large notification volumes need cursor pagination, retention policies,
  and more efficient unread-count materialization.

## Adding another notification type

Call `createNotification` after the relevant business action:

```ts
await createNotification({
  type: "complaint.created",
  title: "New complaint",
  message: "A customer submitted a complaint.",
  link: "/admin/complaints",
  requiredPermission: PERMISSIONS.COMPLAINT.VIEW,
  entityType: "complaint",
  entityId: complaint._id,
});
```

The storage, permission filtering, unread state, SSE connection, and topbar UI
do not need to be rebuilt for each new feature.

## Complete employee-request workflow

The easiest way to understand the implementation is to separate it into two
flows that happen at the same time:

1. The admin browser opens and starts listening.
2. An employee submits a request and the server broadcasts an event.

### Flow A: the admin browser starts listening

#### 1. The admin layout renders the notification bell

The shared admin topbar renders:

```tsx
<NotificationBell />
```

File:

```text
src/components/Layout/Topbar/Topbar.tsx
```

Because every admin page uses this topbar, the notification connection remains
available while the administrator navigates through the dashboard.

#### 2. `NotificationBell` loads history and opens SSE

File:

```text
src/features/admin/notifications/components/NotificationBell.tsx
```

When the component mounts, it performs two operations. First, it fetches
existing notification history:

```text
GET /api/admin/notifications?limit=30
```

Second, it creates the live SSE connection:

```ts
const source = new EventSource("/api/admin/notifications/stream");
```

`EventSource` is the browser's native SSE client. Unlike an ordinary `fetch`,
this request stays open so that the server can continue writing events into the
response.

This is a same-origin request, so the browser automatically sends the NextAuth
session cookie. An authentication token does not need to be placed in the URL.

#### 3. The SSE endpoint authenticates the viewer

Files:

```text
src/app/api/admin/notifications/stream/route.ts
src/features/admin/notifications/server/notification-auth.ts
```

The stream calls:

```ts
const viewer = await getNotificationViewer();
```

The viewer resolver:

1. Reads the NextAuth session.
2. Gets the administrator ID.
3. Allows `superadmin` and `masteradmin` to see all notifications.
4. Loads the assigned role for a normal administrator.
5. Populates that role's permissions.
6. Returns the permission codes.

A resolved viewer looks conceptually like:

```ts
{
  userId: "admin-id",
  canSeeAll: false,
  permissions: ["EMPLOYEE_REQUEST_VIEW", "ORDER_ALL"],
}
```

If the session is invalid, the stream returns HTTP `401`.

#### 4. The server creates the streaming response

The stream route creates:

```ts
const stream = new ReadableStream({
  async start(controller) {
    // Register listeners and write events here.
  },
});
```

A normal API response has a short lifetime:

```text
request → JSON response → connection closes
```

An SSE response has a long lifetime:

```text
request → response opens → event → heartbeat → event → remains open
```

The response includes these important headers:

```http
Content-Type: text/event-stream
Cache-Control: no-cache, no-transform
Connection: keep-alive
X-Accel-Buffering: no
```

`text/event-stream` tells the browser to interpret the body using the SSE
protocol. Disabling buffering allows events to reach the browser immediately
instead of waiting inside a proxy buffer.

#### 5. The stream subscribes to the notification broker

File:

```text
src/features/admin/notifications/server/notification-broker.ts
```

The endpoint calls `subscribeToNotifications()` and gives it a callback. Every
active browser stream therefore has a callback waiting for a notification.

With `REDIS_URL` configured, the server also subscribes to this channel:

```text
holy-gift:admin-notifications
```

Redis Pub/Sub behaves like a live radio channel:

```text
publisher → Redis channel → every current subscriber
```

#### 6. The stream sends heartbeats

Every 20 seconds, the stream sends:

```text
: heartbeat
```

This is an SSE comment. The browser ignores it, but it prevents proxies and
network infrastructure from assuming that an idle connection has been
abandoned. When the browser closes the page, the stream removes its listener
and heartbeat timer.

### Flow B: an employee submits the form

#### 7. The employee presses Submit

File:

```text
src/features/admin/employee-requests/components/EmployeeRegistrationForm.tsx
```

The form's `onSubmit()` function prepares the form data and calls:

```ts
employeeRequestService.createRequest(submitData);
```

#### 8. The client sends a normal POST request

File:

```text
src/features/admin/employee-requests/service/employeeRequestService.ts
```

The service sends:

```ts
fetch("/api/employee-registration", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});
```

This request is not SSE. Registration uses a normal request because the browser
is sending a single command to the server. SSE is used later for continuous
server-to-admin-browser delivery.

#### 9. The registration endpoint stores the employee request

File:

```text
src/app/api/employee-registration/route.ts
```

The endpoint:

1. Validates the submitted data.
2. Connects to MongoDB.
3. Checks whether the request email already exists.
4. Checks whether an administrator already uses that email.
5. Removes `confirmPassword`.
6. Converts date strings into `Date` values.
7. Creates and saves the employee request.

The key operation is:

```ts
const newRequest = new EmployeeRequestModel(processedData);
await newRequest.save();
```

At this point, the business operation has succeeded and the employee request is
permanently stored.

#### 10. The endpoint creates the notification

After saving the employee request, the route calls:

```ts
await createNotification({
  type: "employee_request.created",
  title: "New employee request",
  message: `${newRequest.fullName} submitted an employee registration request.`,
  link: "/admin/user-management/employee-requests",
  requiredPermission: PERMISSIONS.EMPLOYEE_REQUEST.VIEW,
  entityType: "employee_request",
  entityId: newRequest._id,
});
```

Each property has a different responsibility:

- `type` identifies what happened.
- `title` and `message` are displayed to the administrator.
- `link` determines where a click navigates.
- `requiredPermission` determines who can receive and query it.
- `entityType` identifies the kind of business record.
- `entityId` links the notification to the exact record.

`createNotification()` is the reusable entry point for future features.

#### 11. The notification is saved in MongoDB

Files:

```text
src/features/admin/notifications/server/notification-service.ts
src/features/admin/notifications/schema/notification.schema.ts
```

The service performs:

```ts
const document = await NotificationModel.create(input);
```

MongoDB supplies durability:

```text
admin online   → can receive the live event
admin offline  → notification remains stored
server restart → notification remains stored
Redis restart  → notification remains stored
```

The employee-registration route treats notification creation as a secondary
operation. If it fails, the already-saved employee request remains successful;
the applicant must not receive a false failure response for a completed
registration.

#### 12. The notification is published through Redis

After persistence, the notification service calls:

```ts
await publishNotification(notification);
```

The broker publishes the serialized notification to:

```text
holy-gift:admin-notifications
```

The two development modes are:

```text
Without Redis:
POST handler → in-process listener → SSE

With Redis:
POST handler → Redis → subscribed application instance → SSE
```

Redis is important when a registration POST and an administrator's SSE
connection are handled by different Node.js processes or servers.

### Flow C: Redis reaches the SSE connection

#### 13. The subscriber receives and parses the Redis message

The Redis subscriber receives JSON from the channel and invokes every active
notification listener in that application instance.

Before sending the event, the SSE route checks:

```ts
if (canViewNotification(viewer, notification.requiredPermission)) {
  send("notification", notification);
}
```

An employee-request notification requires:

```text
EMPLOYEE_REQUEST_VIEW
```

This authorization happens on the server. Hiding a notification in React alone
would not be secure because a user can call an API manually.

#### 14. The server writes an SSE frame

An event sent across the open HTTP response looks like:

```text
event: notification
data: {"_id":"...","title":"New employee request"}

```

The final blank line is required. In SSE, `\n\n` means that the current event is
complete. The connection remains open after the event so that the server can
send additional events later.

### Flow D: the admin browser handles the event

#### 15. `EventSource` fires the notification listener

In `NotificationBell.tsx`, the browser listens for the named event:

```ts
source.addEventListener("notification", (event) => {
  const notification = JSON.parse(event.data);
});
```

The component then:

1. Adds the new notification at the beginning of the dropdown.
2. Avoids duplicate notification IDs.
3. Increases the unread count.
4. Updates the red topbar badge immediately.

No repeated polling is needed for immediate delivery. The server pushed the
message through the already-open response.

#### 16. The bell dispatches an internal browser event

The component also sends:

```ts
window.dispatchEvent(
  new CustomEvent("admin-notification", { detail: notification }),
);
```

These are two different kinds of events:

- SSE event: application server → browser.
- `CustomEvent`: one component → another component in the same browser tab.

#### 17. An open employee-request page refreshes its table

File:

```text
src/features/admin/employee-requests/components/EmployeeRequestsListPage.tsx
```

The page listens for `admin-notification`. When its type is
`employee_request.created`, it calls its existing request-list API again while
preserving the current search and status filters. This removes the need for a
manual browser refresh.

### Flow E: recovering notifications missed while offline

If an administrator was offline, their browser could not receive the live SSE
event. When they next open the dashboard, `NotificationBell` requests:

```text
GET /api/admin/notifications
```

Files:

```text
src/app/api/admin/notifications/route.ts
src/features/admin/notifications/server/notification-service.ts
```

The endpoint authenticates the user, resolves their permissions, queries the
allowed MongoDB notifications, and returns both the list and unread count.

The recovery rule is:

```text
SSE delivers immediately.
MongoDB recovers anything missed.
```

`EventSource` automatically reconnects after a network failure. The client also
reloads history from MongoDB during an SSE error so that a disconnected browser
does not depend on Redis replay.

This implementation does not currently depend on SSE `Last-Event-ID`. MongoDB
synchronization is the recovery mechanism.

### Flow F: recording read state

When an administrator clicks a notification, the browser sends:

```text
PATCH /api/admin/notifications/{notificationId}/read
```

Files:

```text
src/app/api/admin/notifications/[id]/read/route.ts
src/features/admin/notifications/server/notification-service.ts
src/features/admin/notifications/schema/notification-read.schema.ts
```

The system creates a separate read receipt:

```ts
{
  notificationId: "notification-id",
  userId: "admin-id",
  readAt: new Date(),
}
```

A single global `isRead` value would be incorrect because every administrator
reads the same notification independently:

```text
Notification
├── Admin A: read
├── Admin B: unread
└── Admin C: read
```

The **Mark all read** action uses:

```text
POST /api/admin/notifications/read-all
```

## Complete call path

```text
EmployeeRegistrationForm.onSubmit()
    ↓
employeeRequestService.createRequest()
    ↓
POST /api/employee-registration
    ↓
EmployeeRequestModel.save()
    ↓
createNotification()
    ↓
NotificationModel.create()
    ↓
publishNotification()
    ↓
Redis channel: holy-gift:admin-notifications
    ↓
subscribeToNotifications()
    ↓
SSE server-side permission check
    ↓
ReadableStream writes `event: notification`
    ↓
Browser EventSource receives the event
    ↓
NotificationBell updates its list and unread count
    ↓
Browser CustomEvent is dispatched
    ↓
EmployeeRequestsListPage fetches updated requests
```

## How to observe the workflow

### Browser Network panel

1. Open the admin dashboard.
2. Open browser Developer Tools.
3. Select **Network**.
4. Search for `stream`.
5. Open `/api/admin/notifications/stream`.

The request should remain pending. That is expected because an SSE response is
intentionally kept open. Its response content type should be:

```text
text/event-stream
```

Submit an employee request from another browser and inspect the incoming event.

### Redis subscriber

Run this on the local machine or Droplet that hosts Redis:

```bash
redis-cli SUBSCRIBE holy-gift:admin-notifications
```

Submit an employee registration. The serialized notification should appear in
the terminal. Press `Ctrl + C` to stop subscribing.

### MongoDB

Use MongoDB Compass or the Mongo shell to inspect:

```text
notifications
notificationreads
```

The first collection contains durable notification content. The second contains
per-user read receipts.

## Complaint notification workflow

Complaint notifications use two audience styles:

- A new unassigned complaint is visible to users with
  `COMPLAINT_VIEW_ALL` and to super/master administrators.
- Assignments, team assignments, escalations, SLA warnings, and SLA breaches
  use `recipientUserIds`, so only the selected agents or team members receive
  them. Even a super administrator does not receive a user-targeted alert unless
  that administrator is included in its recipient list.

The currently supported events are:

```text
complaint.created
complaint.assigned
complaint.reassigned
complaint.team_assigned
complaint.escalation
complaint.escalation_reassigned
complaint.sla_warning.first
complaint.sla_warning.second
complaint.sla_warning.critical
complaint.sla_breach
```

For example, an agent assignment follows this path:

```text
POST /api/admin/complaints/{id}/assign
    -> complaint and activity log are saved
    -> createNotification({ recipientUserIds: [agentId] })
    -> MongoDB notification is saved
    -> Redis publishes it
    -> every SSE connection receives the Redis message server-side
    -> canViewNotification checks recipientUserIds
    -> only the assigned agent's SSE stream sends it to the browser
```

SLA alerts are produced when `/api/admin/complaints/sla/monitoring` runs. The
monitoring service finds threshold crossings, creates alerts for the relevant
agent/team lead, and then records that the warning was sent. Therefore, a
production scheduler must call the monitoring endpoint periodically if SLA
warnings are expected without a manual trigger.

## Environment

MongoDB uses the existing `MONGODB_URI`. Set `REDIS_URL` in each production
process that publishes or streams notifications, for example a TLS Redis URL
provided by the chosen Redis host. Never expose this value through a
`NEXT_PUBLIC_` variable because Redis credentials are server-only secrets.
