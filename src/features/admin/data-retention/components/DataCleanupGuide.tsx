"use client";

import { useState } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BACKUP_VALID_MS, RETENTION_TARGETS, confirmationPhrase } from "../lib/retentionPlan";

/** 1–6, or null when there is nothing in progress to point at. */
export type CleanupStep = 1 | 2 | 3 | 4 | 5 | 6;

const BACKUP_VALID_MINUTES = Math.round(BACKUP_VALID_MS / 60000);

interface Step {
  title: string;
  youDo: string;
  happens: string[];
}

const STEPS: Step[] = [
  {
    title: "Choose how much to keep, then Preview",
    youDo: "Pick “Keep the last 3 / 6 / 12 / 24 months” and press Preview.",
    happens: [
      "The system only counts. Nothing is changed or deleted.",
      "You see, per module, how many old records would be removed.",
      "Change the months and preview again as often as you like.",
    ],
  },
  {
    title: "Create the backup",
    youDo: "Press “Create backup”.",
    happens: [
      "The server writes every record that will be deleted into one compressed file (.jsonl.gz).",
      "It can take a few minutes. You can wait on the page; it updates by itself.",
      "Still nothing is deleted. If it fails, press “Try again”.",
      "Starting a new cleanup cancels any earlier one that was not deleted yet.",
    ],
  },
  {
    title: "Download the backup and keep it safe",
    youDo: "Press “Download backup” and save the file somewhere safe (not only on this computer).",
    happens: [
      "Delete stays locked until the whole file has been downloaded.",
      "A copy also stays in the server's backup folder.",
      "This file is the only way to bring the deleted data back.",
    ],
  },
  {
    title: "Confirm the deletion",
    youDo: "Enter your password and type the exact phrase shown (e.g. “DELETE OLDER THAN 6 MONTHS”), then press “Permanently delete”.",
    happens: [
      `Must be done within ${BACKUP_VALID_MINUTES} minutes of the backup finishing. After that, create the backup again so it holds the latest data.`,
      "A wrong password or phrase stops here. Nothing is deleted.",
    ],
  },
  {
    title: "Deletion runs on the server",
    youDo: "Nothing — you may leave the page.",
    happens: [
      "Records are deleted in small batches with short pauses, so the live site keeps working.",
      "The progress shows which module is being cleaned and how many records are gone.",
      "If the server restarts midway, the page says it stopped; press start again and it continues where it left off.",
    ],
  },
  {
    title: "Finished",
    youDo: "Check the History table.",
    happens: [
      "History shows who ran it, the months kept, and how many records were deleted (hover the number for details).",
      "Keep the downloaded backup file for as long as you might need the old data.",
    ],
  },
];

export function DataCleanupGuide({
  currentStep,
  defaultOpen,
}: {
  currentStep: CleanupStep | null;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  const groups = [
    { key: "orders", title: "Orders" },
    { key: "records", title: "Business records" },
    { key: "logs", title: "Logs" },
  ] as const;

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="rounded-lg border bg-muted/30">
        <CollapsibleTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-between h-auto p-4 hover:bg-muted/50"
          >
            <span className="flex items-center gap-2 font-semibold">
              <BookOpen className="h-4 w-4" />
              How Data Cleanup works — read before you start
            </span>
            {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </Button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="space-y-6 px-4 pb-4 text-sm">
            {/* What it is */}
            <section className="space-y-1">
              <h4 className="font-semibold">What this does</h4>
              <p className="text-muted-foreground">
                It permanently removes <strong>old, finished</strong> records to free database
                space and keep the site fast. You choose how many recent months to keep;
                everything newer than that is never touched. Before anything is deleted, the
                system makes a backup file that you must download.
              </p>
            </section>

            {/* Flow */}
            <section className="space-y-3">
              <h4 className="font-semibold">The flow, step by step</h4>
              <ol className="space-y-3">
                {STEPS.map((step, index) => {
                  const number = (index + 1) as CleanupStep;
                  const isCurrent = currentStep === number;
                  const isDone = currentStep !== null && number < currentStep;
                  return (
                    <li
                      key={step.title}
                      className={cn(
                        "rounded-md border bg-background p-3",
                        isCurrent && "border-primary ring-1 ring-primary",
                        isDone && "opacity-70",
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                            isCurrent
                              ? "bg-primary text-primary-foreground"
                              : isDone
                                ? "bg-green-100 text-green-700"
                                : "bg-muted text-muted-foreground",
                          )}
                        >
                          {isDone ? <CheckCircle2 className="h-4 w-4" /> : number}
                        </span>
                        <div className="space-y-1">
                          <p className="font-medium">
                            {step.title}
                            {isCurrent && (
                              <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs font-normal text-primary">
                                You are here
                              </span>
                            )}
                          </p>
                          <p>
                            <span className="font-medium">You: </span>
                            {step.youDo}
                          </p>
                          <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                            {step.happens.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            {/* What is deleted */}
            <section className="space-y-2">
              <h4 className="font-semibold">What gets deleted (only if older than the months you keep)</h4>
              <div className="grid gap-3 md:grid-cols-3">
                {groups.map((group) => (
                  <div key={group.key} className="rounded-md border bg-background p-3">
                    <p className="mb-1 font-medium">{group.title}</p>
                    <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                      {RETENTION_TARGETS.filter((t) => t.group === group.key).map((t) => (
                        <li key={t.key}>
                          {t.label}
                          {t.children?.length ? (
                            <span className="text-xs">
                              {" "}
                              — with their {t.children.map((c) => c.label.toLowerCase()).join(", ")}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* Never deleted */}
            <section className="space-y-1">
              <h4 className="font-semibold">Never deleted, whatever their age</h4>
              <p className="text-muted-foreground">
                Products, customers, admins and employees, roles and permissions, all settings,
                templates, couriers, integrations, coupons, spins and rewards, and all accounting
                (incomes, expenses, purchases and returns, suppliers, payment history, profit &amp;
                loss, incentive reports). Unfinished orders, open tickets and pending requests are
                also kept, even if they are old.
              </p>
            </section>

            {/* Safety */}
            <section className="space-y-2">
              <h4 className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="h-4 w-4 text-green-700" />
                Built-in safety
              </h4>
              <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                <li>Only the masteradmin can see or use this. Superadmins cannot.</li>
                <li>Delete is locked until a backup exists <em>and</em> has been fully downloaded.</li>
                <li>The backup must be less than {BACKUP_VALID_MINUTES} minutes old when you confirm.</li>
                <li>Your password and the typed phrase (like “{confirmationPhrase(6)}”) are both required.</li>
                <li>
                  Any record edited after the backup started is skipped, so everything that gets
                  deleted is guaranteed to be inside your backup file.
                </li>
                <li>Only one cleanup can run at a time.</li>
                <li>Downloading the backup is blocked while safe mode is on.</li>
              </ul>
            </section>

            {/* After */}
            <section className="space-y-1">
              <h4 className="font-semibold">What changes afterwards</h4>
              <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                <li>Reports and dashboards show nothing for the deleted months.</li>
                <li>A customer's order history only shows the months you kept.</li>
                <li>Employee performance and activity for the deleted months are gone.</li>
                <li>Customers, products and stock levels are not affected.</li>
              </ul>
            </section>

            {/* Advice */}
            <section className="space-y-1">
              <h4 className="font-semibold">Good practice</h4>
              <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                <li>Run it at a quiet time (late night) — it shares the database with the live site.</li>
                <li>Start with a longer period (12 or 24 months) the first time.</li>
                <li>Keep the backup file in two places, e.g. a cloud drive and an external disk.</li>
                <li>
                  To restore deleted data, give the backup file to your developer. They run{" "}
                  <code className="rounded bg-muted px-1">pnpm exec tsx scripts/restore-retention-backup.ts &lt;file&gt;</code>.
                </li>
              </ul>
            </section>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
