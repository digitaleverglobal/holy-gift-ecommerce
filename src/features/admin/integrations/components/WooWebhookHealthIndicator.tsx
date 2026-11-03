"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface StoreHealthIssue {
  _id: string;
  display_name: string;
  problems: Array<{ topic: string; state: string }>;
  error_message?: string;
  checked_at?: string;
}

const POLL_MS = 5 * 60 * 1000;

/**
 * Navbar warning shown on every admin page when a WooCommerce store's
 * webhooks are not active — WooCommerce disables them silently after failed
 * deliveries, and orders stop arriving. Renders nothing when all is well or
 * when the viewer cannot manage stores (the API answers 403).
 */
export function WooWebhookHealthIndicator() {
  const [issues, setIssues] = useState<StoreHealthIssue[]>([]);
  // Set once the API refuses this viewer; stops the polling for this page
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(
        "/api/admin/connected-stores/health-summary",
        { cache: "no-store" },
      );
      if (response.status === 401 || response.status === 403) {
        setForbidden(true);
        return setIssues([]);
      }
      if (!response.ok) return setIssues([]);
      const body = await response.json();
      setIssues(body.data?.issues || []);
    } catch {
      // Network blips must not flash a false warning
    }
  }, []);

  useEffect(() => {
    if (forbidden) return;
    void load();
    const interval = window.setInterval(() => void load(), POLL_MS);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [load, forbidden]);

  if (!issues.length) return null;

  const ordersDown = issues.some((issue) =>
    issue.problems.some((problem) => problem.topic.startsWith("order.")),
  );

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "h-8 gap-1.5 rounded-full px-2.5 text-white hover:text-white",
            ordersDown
              ? "bg-red-600 hover:bg-red-700"
              : "bg-amber-600 hover:bg-amber-700",
          )}
          aria-label="WooCommerce sync problem"
        >
          <AlertTriangle className={cn("h-4 w-4", ordersDown && "animate-pulse")} />
          <span className="hidden text-xs font-medium lg:inline">
            {ordersDown ? "Woo orders not syncing" : "Woo sync warning"}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3">
        <div>
          <p className="text-sm font-semibold">WooCommerce sync</p>
          <p className="text-xs text-muted-foreground">
            {ordersDown
              ? "New orders are not reaching the panel. Repair the webhooks, then import the missed orders."
              : "A webhook check needs attention."}
          </p>
        </div>
        <ul className="space-y-2">
          {issues.map((issue) => (
            <li key={issue._id} className="rounded-md border p-2 text-xs">
              <p className="font-medium">{issue.display_name}</p>
              {issue.problems.map((problem) => (
                <p
                  key={problem.topic}
                  className={
                    problem.topic.startsWith("order.")
                      ? "text-red-600"
                      : "text-amber-600"
                  }
                >
                  {problem.topic}: {problem.state.replaceAll("_", " ")}
                </p>
              ))}
              {!issue.problems.length && issue.error_message && (
                <p className="text-amber-600">
                  Could not check: {issue.error_message}
                </p>
              )}
            </li>
          ))}
        </ul>
        <Button asChild size="sm" className="w-full">
          <Link href="/admin/settings/commerce">Open commerce stores</Link>
        </Button>
      </PopoverContent>
    </Popover>
  );
}
