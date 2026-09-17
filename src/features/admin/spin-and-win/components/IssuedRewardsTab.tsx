"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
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
import { AlertTriangle, ExternalLink, RotateCcw, Search } from "lucide-react";
import {
  getIssuedRewards,
  type IssuedReward,
  type IssuedRewardFilters,
} from "../lib/api/spinAndWinApi";
import type { CampaignListItem } from "../lib/api/spinAndWinApi";

// ═══════════════════════════════════════════════════════════════
// ISSUED REWARDS (WINNERS) TAB
// ═══════════════════════════════════════════════════════════════

const STATUS_STYLES: Record<string, string> = {
  available: "bg-blue-100 text-blue-800 border-blue-200",
  used: "bg-green-100 text-green-800 border-green-200",
  expired: "bg-gray-100 text-gray-700 border-gray-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

const REWARD_TYPE_LABELS: Record<string, string> = {
  percentage: "Percentage",
  fixed: "Fixed Amount",
  free_product: "Free Product",
  free_shipping: "Free Shipping",
  none: "No Win",
};

function formatDateTime(value?: Date | string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const EMPTY_FILTERS: IssuedRewardFilters = {
  campaign_id: "",
  reward_type: "",
  status: "",
  search: "",
  order_invoice_id: "",
  start_date: "",
  end_date: "",
  page: 1,
  limit: 20,
};

export function IssuedRewardsTab({
  campaigns,
}: {
  campaigns: CampaignListItem[];
}) {
  const [filters, setFilters] = useState<IssuedRewardFilters>(EMPTY_FILTERS);
  const [rewards, setRewards] = useState<IssuedReward[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // "all" is the Select's placeholder value; the API wants it absent.
      const query: IssuedRewardFilters = { ...filters };
      (Object.keys(query) as (keyof IssuedRewardFilters)[]).forEach((key) => {
        if (query[key] === "all") delete query[key];
      });

      const data = await getIssuedRewards(query);
      setRewards(data.rewards);
      setPagination(data.pagination);
      setSummary(data.summary || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load rewards");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 300);
    return () => clearTimeout(timer);
  }, [load]);

  const set = <K extends keyof IssuedRewardFilters>(
    key: K,
    value: IssuedRewardFilters[K],
  ) => setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));

  return (
    <div className="space-y-4">
      {/* Status summary */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(["available", "used", "expired", "cancelled"] as const).map(
          (status) => (
            <button
              key={status}
              type="button"
              onClick={() =>
                set("status", filters.status === status ? "" : status)
              }
              className={`rounded-lg border p-3 text-left transition ${
                filters.status === status
                  ? "border-primary bg-primary/5"
                  : "hover:bg-muted/50"
              }`}
            >
              <p className="text-xs text-muted-foreground capitalize">
                {status}
              </p>
              <p className="text-lg font-bold">{summary[status] || 0}</p>
            </button>
          ),
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-3 lg:grid-cols-4">
          <div className="space-y-1.5 lg:col-span-2">
            <Label className="text-xs">Search</Label>
            <div className="relative">
              <Search className="absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={filters.search || ""}
                onChange={(e) => set("search", e.target.value)}
                placeholder="Reward code, mobile or customer name"
                className="pl-8"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Campaign</Label>
            <Select
              value={filters.campaign_id || "all"}
              onValueChange={(v) => set("campaign_id", v === "all" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All campaigns" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All campaigns</SelectItem>
                {campaigns.map((campaign) => (
                  <SelectItem key={campaign.id} value={campaign.id}>
                    {campaign.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Reward Type</Label>
            <Select
              value={filters.reward_type || "all"}
              onValueChange={(v) => set("reward_type", v === "all" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {Object.entries(REWARD_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Order Invoice ID</Label>
            <Input
              value={filters.order_invoice_id || ""}
              onChange={(e) => set("order_invoice_id", e.target.value)}
              placeholder="e.g. HG-123456"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">From</Label>
            <Input
              type="date"
              value={filters.start_date || ""}
              onChange={(e) => set("start_date", e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">To</Label>
            <Input
              type="date"
              value={filters.end_date || ""}
              onChange={(e) => set("end_date", e.target.value)}
            />
          </div>

          <div className="flex items-end">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setFilters(EMPTY_FILTERS)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() => void load()}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : rewards.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No rewards match these filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reward ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Mobile</TableHead>
                    <TableHead>Campaign</TableHead>
                    <TableHead>Reward</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Used</TableHead>
                    <TableHead>Order</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rewards.map((reward) => (
                    <TableRow key={reward.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {reward.reward_code}
                      </TableCell>
                      <TableCell className="text-sm">
                        {reward.customer_name}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {reward.phone}
                      </TableCell>
                      <TableCell className="max-w-[160px] truncate text-sm text-muted-foreground">
                        {reward.campaign_name}
                      </TableCell>
                      <TableCell className="text-sm font-medium">
                        {reward.snapshot?.label}
                        {reward.snapshot?.product_title && (
                          <span className="block text-[11px] text-muted-foreground">
                            {reward.snapshot.product_title}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {REWARD_TYPE_LABELS[reward.snapshot?.reward_type] ||
                          reward.snapshot?.reward_type}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={`text-[11px] ${
                            STATUS_STYLES[reward.status] || STATUS_STYLES.expired
                          }`}
                        >
                          {reward.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {formatDateTime(reward.created_at)}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {formatDateTime(reward.expires_at)}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {formatDateTime(reward.used_at)}
                      </TableCell>
                      <TableCell>
                        {reward.order_id ? (
                          <Link
                            href={`/admin/order-management/${reward.order_id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            {reward.order_invoice_id || "View"}
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total}{" "}
            reward{pagination.total === 1 ? "" : "s"}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  page: Math.max(1, (prev.page || 1) - 1),
                }))
              }
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
