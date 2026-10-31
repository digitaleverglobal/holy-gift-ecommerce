"use client";
import { useEffect, useState } from "react";
import TableNoteComponent from "./TableNoteComponent";
import { runOrderRequest } from "../utils/requestQueue";
import { createGenerationCache } from "../utils/generationCache";

// Notes read for the current server result. Rows scrolled back into view
// reuse them; router.refresh() (e.g. after adding a note) starts a new
// generation and reads them again.
const notesCache = createGenerationCache<any[]>();

export function VisibleOrderNote({
  id,
  refreshKey,
}: {
  id: string;
  refreshKey?: unknown;
}) {
  const [notes, setNotes] = useState<any[] | null>(
    () => notesCache.get(refreshKey, id) ?? null,
  );
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const cached = notesCache.get(refreshKey, id);
    setFailed(false);
    if (cached) {
      setNotes(cached);
      return;
    }
    const controller = new AbortController();
    setNotes(null);
    void runOrderRequest(async () => {
      const response = await fetch(
        `/api/admin/order-management/stuff-note?orderId=${encodeURIComponent(id)}&noteType=staff_note`,
        { signal: controller.signal, cache: "no-store" },
      );
      if (!response.ok) throw new Error("Unable to load notes");
      const payload = await response.json();
      const rows = payload?.data?.data;
      if (!Array.isArray(rows)) throw new Error("Unable to load notes");
      if (controller.signal.aborted) return;
      notesCache.set(refreshKey, id, rows);
      setNotes(rows);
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
