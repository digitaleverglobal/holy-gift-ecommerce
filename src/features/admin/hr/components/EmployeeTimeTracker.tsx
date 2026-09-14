"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Coffee,
  LogOut,
  Pause,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  ICurrentSessionData,
  IHRSettings,
  SessionAction,
} from "../types/hr.types";

type ApiResult<T> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: { message?: string };
};
const events = [
  "pointerdown",
  "pointermove",
  "keydown",
  "scroll",
  "touchstart",
] as const;
function formatMinutes(value: number) {
  const seconds = Math.max(0, Math.floor(value * 60));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function EmployeeTimeTracker() {
  const [session, setSession] = useState<ICurrentSessionData | null>(null);
  const [settings, setSettings] = useState<IHRSettings | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [tick, setTick] = useState(Date.now());
  const activityAt = useRef(Date.now());
  const sessionReceivedAt = useRef(Date.now());
  const idleSent = useRef(false);
  const mounted = useRef(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({
    active: false,
    moved: false,
    offsetX: 0,
    offsetY: 0,
  });
  const [position, setPosition] = useState<{ x: number; y: number } | null>(
    null,
  );

  const clampPosition = useCallback((x: number, y: number) => {
    const width = containerRef.current?.offsetWidth || 320;
    const height = containerRef.current?.offsetHeight || 180;
    return {
      x: Math.max(8, Math.min(x, window.innerWidth - width - 8)),
      y: Math.max(8, Math.min(y, window.innerHeight - height - 8)),
    };
  }, []);

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      active: true,
      moved: false,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const next = clampPosition(
      event.clientX - dragRef.current.offsetX,
      event.clientY - dragRef.current.offsetY,
    );
    dragRef.current.moved = true;
    setPosition(next);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const toggleExpanded = () => {
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    setExpanded((value) => !value);
  };

  const request = useCallback(
    async <T,>(url: string, init?: RequestInit): Promise<ApiResult<T>> => {
      const response = await fetch(url, { cache: "no-store", ...init });
      const result = (await response.json().catch(() => ({
        success: false,
        error: {
          message: `Attendance service returned HTTP ${response.status}`,
        },
      }))) as ApiResult<T>;
      if (!response.ok || !result.success)
        throw new Error(
          result.error?.message || result.message || "Request failed",
        );
      return result;
    },
    [],
  );
  const refresh = useCallback(async () => {
    try {
      const result = await request<ICurrentSessionData | null>(
        "/api/admin/hr/sessions",
      );
      if (mounted.current) {
        sessionReceivedAt.current = Date.now();
        setSession(result.data ?? null);
        setAllowed(true);
        setError(null);
      }
    } catch (error: any) {
      if (String(error.message).toLowerCase().includes("permission")) {
        setAllowed(false);
      } else {
        setAllowed(true);
        setError(error.message || "Attendance service is unavailable");
      }
    }
  }, [request]);
  const act = useCallback(
    async (action: SessionAction) => {
      setBusy(true);
      setError(null);
      try {
        const result = await request<ICurrentSessionData | null>(
          "/api/admin/hr/sessions",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action }),
          },
        );
        if (action === "end") setSession(null);
        else if (result.data && "login_time" in result.data) {
          sessionReceivedAt.current = Date.now();
          setSession(result.data);
        }
        idleSent.current = false;
        if (action !== "heartbeat")
          toast.success(result.message || "Attendance updated");
      } catch (error: any) {
        setError(error.message || "Attendance action failed");
        toast.error(error.message || "Attendance action failed");
        await refresh();
      } finally {
        setBusy(false);
      }
    },
    [refresh, request],
  );

  useEffect(() => {
    mounted.current = true;
    const savedPosition = localStorage.getItem("attendance-widget-position");
    if (savedPosition) {
      try {
        const parsed = JSON.parse(savedPosition) as { x?: number; y?: number };
        if (Number.isFinite(parsed.x) && Number.isFinite(parsed.y))
          setPosition(clampPosition(parsed.x!, parsed.y!));
      } catch {
        localStorage.removeItem("attendance-widget-position");
      }
    }
    Promise.all([
      refresh(),
      request<IHRSettings>("/api/admin/hr/settings")
        .then((value) => setSettings(value.data || null))
        .catch((failure) =>
          setError(failure.message || "Could not load attendance settings"),
        ),
    ]);
    return () => {
      mounted.current = false;
    };
  }, [clampPosition, refresh, request]);
  useEffect(() => {
    const keepOnScreen = () =>
      setPosition((current) =>
        current ? clampPosition(current.x, current.y) : current,
      );
    window.addEventListener("resize", keepOnScreen);
    return () => window.removeEventListener("resize", keepOnScreen);
  }, [clampPosition]);
  useEffect(() => {
    if (position)
      localStorage.setItem(
        "attendance-widget-position",
        JSON.stringify(position),
      );
  }, [position]);
  useEffect(() => {
    if (!expanded || !position) return;
    const frame = window.requestAnimationFrame(() =>
      setPosition((current) => {
        if (!current) return current;
        const next = clampPosition(current.x, current.y);
        return next.x === current.x && next.y === current.y ? current : next;
      }),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [clampPosition, expanded, position]);
  useEffect(() => {
    const update = () => {
      activityAt.current = Date.now();
      idleSent.current = false;
    };
    events.forEach((event) =>
      document.addEventListener(event, update, { passive: true }),
    );
    return () =>
      events.forEach((event) => document.removeEventListener(event, update));
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!session || session.status !== "active" || !settings) return;
    const heartbeat = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const idleMs = Date.now() - activityAt.current;
      if (
        !settings.enable_idle_detection ||
        idleMs < settings.idle_threshold_minutes * 60000
      )
        void request<ICurrentSessionData>("/api/admin/hr/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "heartbeat" }),
        })
          .then((result) => {
            if (result.data) {
              sessionReceivedAt.current = Date.now();
              setSession(result.data);
            }
          })
          .catch(() => refresh());
    }, settings.heartbeat_interval_seconds * 1000);
    return () => window.clearInterval(heartbeat);
  }, [act, refresh, request, session?.session_id, session?.status, settings]);
  useEffect(() => {
    if (
      !session ||
      session.status !== "active" ||
      !settings?.enable_idle_detection
    )
      return;
    const watchdog = window.setInterval(() => {
      if (document.visibilityState !== "visible" || idleSent.current) return;
      if (
        Date.now() - activityAt.current >=
        settings.idle_threshold_minutes * 60000
      ) {
        idleSent.current = true;
        void act("idle");
      }
    }, 1000);
    return () => window.clearInterval(watchdog);
  }, [act, session?.session_id, session?.status, settings]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === "attendance-session-updated") void refresh();
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [refresh]);
  useEffect(() => {
    if (session)
      localStorage.setItem("attendance-session-updated", String(Date.now()));
  }, [session?.status]);

  const elapsed = useMemo(() => {
    if (!session) return 0;
    if (session.status !== "active") return session.current_work_duration;
    return (
      session.current_work_duration +
      Math.max(0, tick - sessionReceivedAt.current) / 60000
    );
  }, [session, tick]);
  const currentBreak = useMemo(
    () =>
      session?.status === "on_break"
        ? session.current_break_duration +
          Math.max(0, tick - sessionReceivedAt.current) / 60000
        : 0,
    [session, tick],
  );
  if (allowed === false) return null;
  if (error && (!settings || allowed !== true))
    return (
      <div
        ref={containerRef}
        className="fixed z-50 w-80 max-w-[calc(100vw-2rem)]"
        style={
          position
            ? { left: position.x, top: position.y }
            : { right: 16, bottom: 16 }
        }
      >
        <Card className="border-red-200 shadow-xl">
          <CardHeader
            className="cursor-grab touch-none select-none pb-2 active:cursor-grabbing"
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <CardTitle className="flex items-center gap-2 text-sm text-red-700">
              <AlertTriangle className="h-4 w-4" /> Attendance unavailable
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">{error}</p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => void refresh()}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  if (allowed !== true || !settings) return null;
  if (!session)
    return (
      <div
        ref={containerRef}
        className="fixed z-50 w-80 max-w-[calc(100vw-2rem)]"
        style={
          position
            ? { left: position.x, top: position.y }
            : { right: 16, bottom: 16 }
        }
      >
        <Card className="w-full shadow-xl">
          <CardHeader
            className="cursor-grab touch-none select-none pb-2 active:cursor-grabbing"
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4" />
              Attendance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              className="w-full"
              disabled={busy}
              onClick={() => act("start")}
            >
              <Play className="mr-2 h-4 w-4" />
              Start work
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  const onBreak = session.status === "on_break";
  const paused = session.status === "paused";
  const idle = paused && session.current_interval_type === "idle";
  const inactiveSeconds = Math.max(
    0,
    Math.floor((tick - activityAt.current) / 1000),
  );
  const idleThresholdSeconds = settings.idle_threshold_minutes * 60;
  const warningThresholdSeconds = settings.warning_threshold_idle * 60;
  const showIdleWarning =
    session.status === "active" &&
    settings.enable_idle_detection &&
    settings.enable_idle_warnings &&
    inactiveSeconds >= warningThresholdSeconds;
  const breakExceeded = onBreak && currentBreak > settings.max_break_time;

  return (
    <div
      ref={containerRef}
      className="fixed z-50 w-80 max-w-[calc(100vw-2rem)]"
      style={
        position
          ? { left: position.x, top: position.y }
          : { right: 16, bottom: 16 }
      }
    >
      <Card className="shadow-xl">
        <CardHeader
          className="cursor-grab touch-none select-none pb-2 active:cursor-grabbing"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClick={toggleExpanded}
        >
          <CardTitle className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Attendance
            </span>
            {expanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </CardTitle>
        </CardHeader>
        {expanded && (
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="outline">
                {onBreak
                  ? "On break"
                  : idle
                    ? "Idle"
                    : paused
                      ? "Paused"
                      : "Working"}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Started{" "}
                {new Date(session.login_time).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className="rounded-lg bg-muted p-3 text-center">
              <div className="text-xs text-muted-foreground">
                {onBreak ? "Current break" : "Work duration"}
              </div>
              <div className="font-mono text-2xl font-semibold">
                {formatMinutes(onBreak ? currentBreak : elapsed)}
              </div>
            </div>
            {breakExceeded && (
              <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700">
                <AlertTriangle className="h-4 w-4" />
                Break allowance exceeded
              </div>
            )}
            {session.status === "active" && settings.enable_idle_detection && (
              <div className="rounded-md border bg-muted/40 p-2 text-xs text-muted-foreground">
                {showIdleWarning ? (
                  <span className="flex items-center gap-2 text-amber-700">
                    <AlertTriangle className="h-4 w-4" /> Idle pause in{" "}
                    {formatMinutes(
                      Math.max(0, idleThresholdSeconds - inactiveSeconds) / 60,
                    )}
                  </span>
                ) : (
                  <>
                    Idle detection active · pauses after{" "}
                    {settings.idle_threshold_minutes} minute
                    {settings.idle_threshold_minutes === 1 ? "" : "s"}
                  </>
                )}
              </div>
            )}
            {idle && (
              <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-700">
                <AlertTriangle className="h-4 w-4" /> Automatically paused
                because no activity was detected.
              </div>
            )}
            <div className="grid gap-2">
              {session.status === "active" && (
                <>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => act("break_start")}
                  >
                    <Coffee className="mr-2 h-4 w-4" />
                    Start break
                  </Button>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => act("pause")}
                  >
                    <Pause className="mr-2 h-4 w-4" />
                    Pause
                  </Button>
                </>
              )}
              {onBreak && (
                <Button disabled={busy} onClick={() => act("break_end")}>
                  <Play className="mr-2 h-4 w-4" />
                  End break
                </Button>
              )}
              {paused && (
                <Button disabled={busy} onClick={() => act("resume")}>
                  <Play className="mr-2 h-4 w-4" />
                  Resume
                </Button>
              )}
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("End your work session now?"))
                    void act("end");
                }}
              >
                <LogOut className="mr-2 h-4 w-4" />
                End work
              </Button>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
