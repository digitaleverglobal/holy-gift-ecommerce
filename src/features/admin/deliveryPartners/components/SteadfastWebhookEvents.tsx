"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type View = "events" | "dead_letters";

interface WebhookEvent {
  _id: string;
  consignment_id?: number;
  notification_type: string;
  status?: string;
  tracking_message: string;
  updated_at: string;
  webhook_received_at: string;
  order_id?: { _id: string; invoice_id?: string; order_status?: string } | null;
  raw_payload?: Record<string, unknown>;
}

interface DeadLetter {
  _id: string;
  error_message: string;
  resolved: boolean;
  received_at: string;
  payload?: unknown;
}

interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

const NOTIFICATION_TYPES = [
  "delivery_status",
  "tracking_update",
  "consignment_update",
  "cancel_request",
  "return_list_accepted",
  "payment_request",
  "return_request",
  "pickup_request",
  "user_update",
];

const LIMIT = 25;

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : format(date, "dd MMM yyyy, HH:mm:ss");
}

// The stored notification_type is only "delivery_status" or "tracking_update";
// the real Steadfast event type lives in the payload.
function eventTypeOf(event: WebhookEvent) {
  const fromPayload = event.raw_payload?.notification_type;
  return typeof fromPayload === "string" ? fromPayload : event.notification_type;
}

function PayloadBlock({ value }: { value: unknown }) {
  return (
    <pre className="mt-2 max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function SteadfastWebhookEvents() {
  const [view, setView] = useState<View>("events");
  const [page, setPage] = useState(1);
  const [consignmentInput, setConsignmentInput] = useState("");
  const [consignmentId, setConsignmentId] = useState("");
  const [notificationType, setNotificationType] = useState("");
  const [data, setData] = useState<Page<WebhookEvent | DeadLetter> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openRows, setOpenRows] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      view,
      page: String(page),
      limit: String(LIMIT),
      raw: "true",
    });
    if (view === "events") {
      if (consignmentId) params.set("consignment_id", consignmentId);
      if (notificationType) params.set("notification_type", notificationType);
    }
    try {
      const response = await fetch(
        `/api/admin/steadfast-webhook-events?${params.toString()}`,
        { cache: "no-store" },
      );
      const body = await response.json();
      if (!response.ok || !body.success) {
        setError(body.message || "Could not load webhook events");
        setData(null);
        return;
      }
      setData(body.data);
    } catch {
      setError("Could not load webhook events");
    } finally {
      setLoading(false);
    }
  }, [view, page, consignmentId, notificationType]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRow = (id: string) =>
    setOpenRows((prev) => ({ ...prev, [id]: !prev[id] }));

  const switchView = (next: View) => {
    setView(next);
    setPage(1);
    setOpenRows({});
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="text-xl font-semibold">Steadfast webhook events</h1>
        <p className="text-sm text-muted-foreground">
          Events Steadfast sent to our webhook, newest first. Open a row to see the payload as received.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={view === "events" ? "default" : "outline"}
          onClick={() => switchView("events")}
        >
          Events
        </Button>
        <Button
          variant={view === "dead_letters" ? "default" : "outline"}
          onClick={() => switchView("dead_letters")}
        >
          Failed (dead letters)
        </Button>
      </div>

      {view === "events" && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setConsignmentId(consignmentInput.trim());
          }}
        >
          <Input
            className="w-48"
            inputMode="numeric"
            placeholder="Consignment ID"
            value={consignmentInput}
            onChange={(e) => setConsignmentInput(e.target.value)}
          />
          <select
            className="h-9 rounded-md border bg-background px-3 text-sm"
            value={notificationType}
            onChange={(e) => {
              setPage(1);
              setNotificationType(e.target.value);
            }}
          >
            <option value="">All event types</option>
            {NOTIFICATION_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <Button type="submit" variant="outline">
            Search
          </Button>
          {(consignmentId || notificationType) && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setConsignmentInput("");
                setConsignmentId("");
                setNotificationType("");
                setPage(1);
              }}
            >
              Clear
            </Button>
          )}
        </form>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}

      {!loading && data && view === "events" && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Received</TableHead>
              <TableHead>Event</TableHead>
              <TableHead>Consignment</TableHead>
              <TableHead>Order / Invoice</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Message</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data.items as WebhookEvent[]).length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  No events found
                </TableCell>
              </TableRow>
            )}
            {(data.items as WebhookEvent[]).map((event) => (
              <Fragment key={event._id}>
                <TableRow>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(event.webhook_received_at)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{eventTypeOf(event)}</Badge>
                  </TableCell>
                  <TableCell>{event.consignment_id ?? "-"}</TableCell>
                  <TableCell>
                    {event.order_id?.invoice_id ?? "-"}
                    {event.order_id?.order_status && (
                      <div className="text-xs text-muted-foreground">
                        {event.order_id.order_status}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>{event.status ?? "-"}</TableCell>
                  <TableCell className="max-w-md">{event.tracking_message}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleRow(event._id)}
                    >
                      {openRows[event._id] ? "Hide" : "Payload"}
                    </Button>
                  </TableCell>
                </TableRow>
                {openRows[event._id] && (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <PayloadBlock value={event.raw_payload ?? null} />
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      )}

      {!loading && data && view === "dead_letters" && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Received</TableHead>
              <TableHead>Error</TableHead>
              <TableHead>Resolved</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data.items as DeadLetter[]).length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  No failed webhooks
                </TableCell>
              </TableRow>
            )}
            {(data.items as DeadLetter[]).map((letter) => (
              <Fragment key={letter._id}>
                <TableRow>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(letter.received_at)}
                  </TableCell>
                  <TableCell className="max-w-md">{letter.error_message}</TableCell>
                  <TableCell>{letter.resolved ? "Yes" : "No"}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleRow(letter._id)}
                    >
                      {openRows[letter._id] ? "Hide" : "Payload"}
                    </Button>
                  </TableCell>
                </TableRow>
                {openRows[letter._id] && (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <PayloadBlock value={letter.payload ?? null} />
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      )}

      {data && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {data.total} total · page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
