"use client";
import { useEffect, useState } from "react";
import TableNoteComponent from "./TableNoteComponent";
import { runOrderRequest } from "../utils/requestQueue";

export function VisibleOrderNote({
  id,
  refreshKey,
}: {
  id: string;
  refreshKey?: unknown;
}) {
  const [notes, setNotes] = useState<any[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setNotes(null);
    setFailed(false);
    void runOrderRequest(async () => {
      const response = await fetch(
        `/api/admin/order-management/stuff-note?orderId=${encodeURIComponent(id)}&noteType=staff_note`,
        { signal: controller.signal, cache: "no-store" },
      );
      if (!response.ok) throw new Error("Unable to load notes");
      const payload = await response.json();
      const rows = payload?.data?.data;
      if (!Array.isArray(rows)) throw new Error("Unable to load notes");
      if (!controller.signal.aborted) setNotes(rows);
    }, controller.signal).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [id, refreshKey, retry]);
  if (failed)
    return (
      <button
        className="text-xs underline"
        onClick={() => setRetry((value) => value + 1)}
      >
        Retry notes
      </button>
    );
  if (!notes)
    return (
      <span className="text-xs text-gray-500" role="status">
        Loading notes…
      </span>
    );
  return (
    <TableNoteComponent
      data={{
        id,
        note: notes[0]?.content || "",
        url: "/order-management/stuff-note",
      }}
      notes={notes}
      fresh
    />
  );
}
