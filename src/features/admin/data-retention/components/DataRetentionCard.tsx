"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertTriangle, Database, Download, Loader2, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  BACKUP_VALID_MS,
  RETENTION_MONTH_OPTIONS,
  RETENTION_TARGETS,
  confirmationPhrase,
} from "../lib/retentionPlan";
import { DataCleanupGuide, type CleanupStep } from "./DataCleanupGuide";

interface PreviewRow {
  key: string;
  label: string;
  group: "orders" | "records" | "logs";
  count: number;
  children: string[];
}

interface Run {
  _id: string;
  months: number;
  cutoff: string;
  status: "awaiting_backup" | "backup_ready" | "running" | "completed" | "failed" | "cancelled";
  created_by_email?: string;
  backup_started_at?: string;
  backup_completed_at?: string;
  backup_size?: number;
  backup_downloaded_at?: string;
  backup_error?: string;
  backup_counts?: Record<string, number>;
  deleted_counts?: Record<string, number>;
  current_target?: string;
  heartbeat_at?: string;
  finished_at?: string;
  error?: string;
  createdAt: string;
}

const GROUP_LABELS: Record<PreviewRow["group"], string> = {
  orders: "Orders",
  records: "Business records",
  logs: "Logs",
};

// Every target and child key → its label, for the progress and backup lists
const KEY_LABELS: Record<string, string> = Object.fromEntries(
  RETENTION_TARGETS.flatMap((t) => [
    [t.key, t.label],
    ...(t.children ?? []).map((c) => [c.key, c.label]),
  ]),
);

const STATUS_BADGE: Record<Run["status"], { label: string; className: string }> = {
  awaiting_backup: { label: "Waiting for backup", className: "bg-gray-100 text-gray-700" },
  backup_ready: { label: "Backup ready", className: "bg-blue-100 text-blue-700" },
  running: { label: "Deleting…", className: "bg-amber-100 text-amber-800" },
  completed: { label: "Completed", className: "bg-green-100 text-green-700" },
  failed: { label: "Failed", className: "bg-red-100 text-red-700" },
  cancelled: { label: "Cancelled", className: "bg-gray-100 text-gray-500" },
};

const fmtDate = (value?: string) =>
  value
    ? new Date(value).toLocaleString("en-GB", {
        timeZone: "Asia/Dhaka",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
const sum = (counts?: Record<string, number>) =>
  Object.values(counts ?? {}).reduce((total, n) => total + (n || 0), 0);

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body?.error?.message || body?.message || "Request failed");
  }
  return body.data as T;
}

export default function DataRetentionCard() {
  const [months, setMonths] = useState<number>(6);
  const [preview, setPreview] = useState<{ cutoff: string; rows: PreviewRow[] } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [runs, setRuns] = useState<Run[]>([]);
  const [starting, setStarting] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [executing, setExecuting] = useState(false);

  const [runsLoaded, setRunsLoaded] = useState(false);

  const loadRuns = useCallback(async () => {
    try {
      setRuns(await api<Run[]>("/api/admin/data-retention/runs"));
    } catch (error) {
      console.error("Failed to load cleanups:", error);
    } finally {
      setRunsLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  // The newest cleanup that is not finished is the one being worked on
  const activeRun = useMemo(
    () => runs.find((r) => ["awaiting_backup", "backup_ready", "running"].includes(r.status)) ??
      (runs[0]?.status === "failed" ? runs[0] : undefined),
    [runs],
  );

  // Poll while the backup is being written or downloaded, or a deletion runs
  const waitingForServer =
    !!activeRun &&
    (activeRun.status === "running" ||
      (activeRun.status === "awaiting_backup" && !!activeRun.backup_started_at && !activeRun.backup_error) ||
      (activeRun.status === "backup_ready" && !activeRun.backup_downloaded_at));
  useEffect(() => {
    if (!waitingForServer) return;
    const timer = setInterval(loadRuns, 3000);
    return () => clearInterval(timer);
  }, [waitingForServer, loadRuns]);

  const runPreview = async () => {
    setPreviewing(true);
    setPreview(null);
    try {
      setPreview(
        await api("/api/admin/data-retention/preview", {
          method: "POST",
          body: JSON.stringify({ months }),
        }),
      );
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setPreviewing(false);
    }
  };

  // The server writes the backup to its own disk first; this only starts it
  const createBackup = async (runId: string) => {
    await api(`/api/admin/data-retention/runs/${runId}/backup`, { method: "POST" });
    toast.info("Creating the backup on the server. This can take a few minutes.");
    await loadRuns();
  };

  const downloadBackup = (runId: string) => {
    const link = document.createElement("a");
    link.href = `/api/admin/data-retention/runs/${runId}/backup`;
    link.download = "";
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.info("Download started. Delete unlocks once the whole file has been sent.");
  };

  const startCleanup = async () => {
    setStarting(true);
    try {
      const run = await api<Run>("/api/admin/data-retention/runs", {
        method: "POST",
        body: JSON.stringify({ months }),
      });
      await createBackup(run._id);
    } catch (error) {
      toast.error((error as Error).message);
      await loadRuns();
    } finally {
      setStarting(false);
    }
  };

  const retryBackup = async (runId: string) => {
    setStarting(true);
    try {
      await createBackup(runId);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setStarting(false);
    }
  };

  const execute = async (run: Run) => {
    setExecuting(true);
    try {
      await api(`/api/admin/data-retention/runs/${run._id}/execute`, {
        method: "POST",
        body: JSON.stringify({ password, confirmation }),
      });
      setPassword("");
      setConfirmation("");
      toast.success("Cleanup started. You can follow the progress here.");
      await loadRuns();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setExecuting(false);
    }
  };

  const backupFresh =
    !!activeRun?.backup_completed_at &&
    Date.now() - new Date(activeRun.backup_completed_at).getTime() < BACKUP_VALID_MS;
  const staleRunning =
    activeRun?.status === "running" &&
    (!activeRun.heartbeat_at || Date.now() - new Date(activeRun.heartbeat_at).getTime() > 5 * 60 * 1000);
  const canExecute =
    !!activeRun &&
    ((activeRun.status === "backup_ready" && backupFresh && !!activeRun.backup_downloaded_at) ||
      (activeRun.status === "failed" && !!activeRun.backup_downloaded_at) ||
      staleRunning);
  const fmtSize = (bytes?: number) =>
    bytes == null
      ? ""
      : bytes > 1024 * 1024
        ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
        : `${Math.ceil(bytes / 1024)} KB`;

  // Which guide step the masteradmin is on, from the cleanup's real state
  const currentStep: CleanupStep = !activeRun
    ? runs[0]?.status === "completed" && !preview
      ? 6
      : 1
    : activeRun.status === "awaiting_backup"
      ? 2
      : activeRun.status === "backup_ready"
        ? !activeRun.backup_downloaded_at
          ? 3
          : backupFresh
            ? 4
            : 2
        : activeRun.status === "running"
          ? 5
          : activeRun.backup_downloaded_at // failed
            ? 4
            : 2;

  const groups = (["orders", "records", "logs"] as const).map((group) => ({
    group,
    rows: preview?.rows.filter((r) => r.group === group) ?? [],
  }));

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5 text-destructive" />
          Data Cleanup
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Free database space by permanently deleting old orders, business records and logs.
          The chosen recent period is always kept.
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Remounts once history loads: open by default until a cleanup has completed */}
        <DataCleanupGuide
          key={runsLoaded ? "loaded" : "loading"}
          currentStep={currentStep}
          defaultOpen={!runs.some((r) => r.status === "completed")}
        />

        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Deleted records can only come back from the backup file. Reports, customer order
            history and employee performance for the deleted months will be empty.
          </AlertDescription>
        </Alert>

        {/* Step 1: choose and preview */}
        <div className="space-y-3">
          <h3 className="font-semibold">1. Choose what to keep</h3>
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label>Keep the last</Label>
              <Select
                value={String(months)}
                onValueChange={(v) => {
                  setMonths(Number(v));
                  setPreview(null);
                }}
                disabled={activeRun?.status === "running"}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RETENTION_MONTH_OPTIONS.map((m) => (
                    <SelectItem key={m} value={String(m)}>
                      {m} months
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" onClick={runPreview} disabled={previewing}>
              {previewing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
              Preview
            </Button>
          </div>

          {previewing && (
            <p className="text-sm text-muted-foreground">Counting records. This can take a minute…</p>
          )}

          {preview && (
            <div className="space-y-3">
              <p className="text-sm">
                Records created before <strong>{fmtDate(preview.cutoff)}</strong> would be deleted:{" "}
                <strong>{sum(Object.fromEntries(preview.rows.map((r) => [r.key, r.count]))).toLocaleString()}</strong>{" "}
                main records, plus their linked items.
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Module</TableHead>
                    <TableHead className="text-right">Records to delete</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {groups.map(({ group, rows }) => [
                    <TableRow key={group} className="bg-muted/50">
                      <TableCell colSpan={2} className="font-semibold">
                        {GROUP_LABELS[group]}
                      </TableCell>
                    </TableRow>,
                    ...rows.map((row) => (
                      <TableRow key={row.key}>
                        <TableCell>
                          {row.label}
                          {row.children.length > 0 && (
                            <div className="text-xs text-muted-foreground">
                              With their {row.children.join(", ").toLowerCase()}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {row.count.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    )),
                  ])}
                </TableBody>
              </Table>
              <p className="text-xs text-muted-foreground">
                Never deleted: products, customers, admins, roles, settings, templates, couriers,
                integrations, coupons, spins and rewards, and all accounting (incomes, expenses,
                purchases, suppliers, payment history, profit &amp; loss, incentive reports).
                Unfinished orders, tickets and requests are kept whatever their age.
              </p>
            </div>
          )}
        </div>

        {/* Step 2: backup */}
        <div className="space-y-3">
          <h3 className="font-semibold">2. Back up and download</h3>
          {activeRun && activeRun.status !== "failed" ? (
            <div className="rounded-lg border p-3 text-sm space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={STATUS_BADGE[activeRun.status].className}>
                  {STATUS_BADGE[activeRun.status].label}
                </Badge>
                <span>
                  Keep the last {activeRun.months} months · delete before {fmtDate(activeRun.cutoff)}
                </span>
              </div>
              {activeRun.status === "awaiting_backup" && !activeRun.backup_started_at && (
                <Button size="sm" onClick={() => retryBackup(activeRun._id)} disabled={starting}>
                  Create backup
                </Button>
              )}
              {activeRun.status === "awaiting_backup" && activeRun.backup_started_at && !activeRun.backup_error && (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating the backup on the server (started {fmtDate(activeRun.backup_started_at)})…
                </p>
              )}
              {activeRun.status === "awaiting_backup" && activeRun.backup_error && (
                <div className="space-y-2">
                  <p className="text-destructive">Backup failed: {activeRun.backup_error}</p>
                  <Button size="sm" onClick={() => retryBackup(activeRun._id)} disabled={starting}>
                    Try again
                  </Button>
                </div>
              )}
              {activeRun.status === "backup_ready" && (
                <div className="space-y-2">
                  <p>
                    Backup ready {fmtDate(activeRun.backup_completed_at)}:{" "}
                    {sum(activeRun.backup_counts).toLocaleString()} records, {fmtSize(activeRun.backup_size)}.
                    A copy stays on the server.
                    {!backupFresh && (
                      <span className="text-destructive"> Older than an hour: create it again to delete.</span>
                    )}
                  </p>
                  <p className={activeRun.backup_downloaded_at ? "text-green-700" : "text-amber-700"}>
                    {activeRun.backup_downloaded_at
                      ? `Downloaded ${fmtDate(activeRun.backup_downloaded_at)}`
                      : "Not downloaded yet: download it before deleting."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => downloadBackup(activeRun._id)}>
                      <Download className="h-4 w-4 mr-2" />
                      Download backup
                    </Button>
                    {!backupFresh && (
                      <Button size="sm" variant="outline" onClick={() => retryBackup(activeRun._id)} disabled={starting}>
                        Create again
                      </Button>
                    )}
                  </div>
                </div>
              )}
              {["awaiting_backup", "backup_ready"].includes(activeRun.status) && (
                <Button size="sm" variant="ghost" onClick={startCleanup} disabled={starting}>
                  Start over with {months} months
                </Button>
              )}
            </div>
          ) : (
            <Button onClick={startCleanup} disabled={starting}>
              {starting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
              Create backup (keep last {months} months)
            </Button>
          )}
          <p className="text-xs text-muted-foreground">
            A .jsonl.gz file with every record that will be deleted. The server keeps a copy in its
            backup folder; store the downloaded one safely too. Restore with{" "}
            <code>pnpm exec tsx scripts/restore-retention-backup.ts &lt;file&gt;</code>.
          </p>
        </div>

        {/* Step 3: delete */}
        <div className="space-y-3">
          <h3 className="font-semibold">3. Delete</h3>
          {activeRun?.status === "running" && !staleRunning ? (
            <div className="rounded-lg border p-3 text-sm space-y-1">
              <p className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Deleting {activeRun.current_target ? `${activeRun.current_target}…` : "…"}{" "}
                {sum(activeRun.deleted_counts).toLocaleString()} records so far
              </p>
              <p className="text-muted-foreground">
                It runs on the server in small batches; you can leave this page.
              </p>
            </div>
          ) : canExecute && activeRun ? (
            <div className="space-y-3 rounded-lg border border-destructive/40 p-3">
              {staleRunning && (
                <p className="text-sm text-amber-700">
                  This cleanup stopped (the server may have restarted). Start it again to finish.
                </p>
              )}
              {activeRun.status === "failed" && (
                <p className="text-sm text-destructive">Last attempt failed: {activeRun.error}</p>
              )}
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="retention-password">Your password</Label>
                  <Input
                    id="retention-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={executing}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="retention-confirm">
                    Type <strong>{confirmationPhrase(activeRun.months)}</strong>
                  </Label>
                  <Input
                    id="retention-confirm"
                    value={confirmation}
                    onChange={(e) => setConfirmation(e.target.value)}
                    disabled={executing}
                    autoComplete="off"
                  />
                </div>
              </div>
              <Button
                variant="destructive"
                onClick={() => execute(activeRun)}
                disabled={
                  executing ||
                  !password ||
                  confirmation.trim() !== confirmationPhrase(activeRun.months)
                }
              >
                {executing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
                Permanently delete
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Available once a backup from the last hour is ready and has been downloaded.
            </p>
          )}
        </div>

        {/* History */}
        {runs.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-semibold">History</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Started</TableHead>
                  <TableHead>By</TableHead>
                  <TableHead>Kept</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Deleted</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((run) => (
                  <TableRow key={run._id}>
                    <TableCell>{fmtDate(run.createdAt)}</TableCell>
                    <TableCell>{run.created_by_email || "—"}</TableCell>
                    <TableCell>
                      Last {run.months} months
                      <div className="text-xs text-muted-foreground">before {fmtDate(run.cutoff)}</div>
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE[run.status].className}>
                        {STATUS_BADGE[run.status].label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <span title={Object.entries(run.deleted_counts ?? {})
                        .filter(([, n]) => n)
                        .map(([key, n]) => `${KEY_LABELS[key] ?? key}: ${n}`)
                        .join("\n")}>
                        {sum(run.deleted_counts).toLocaleString()}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
