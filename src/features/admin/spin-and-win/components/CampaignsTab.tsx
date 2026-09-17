"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Edit,
  ImageIcon,
  Infinity as InfinityIcon,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { CampaignFormDialog } from "./CampaignFormDialog";
import { RewardSegmentDialog } from "./RewardSegmentDialog";
import {
  deleteCampaign,
  deleteReward,
  getCampaign,
  getCampaigns,
  updateCampaign,
  type CampaignListItem,
  type RewardSegment,
} from "../lib/api/spinAndWinApi";
import {
  getSegmentImageCoverage,
  getSegmentImageError,
} from "../lib/segmentImages";
import type { ISpinCampaign } from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// CAMPAIGNS TAB — list, activate, and manage wheel segments
// ═══════════════════════════════════════════════════════════════

const REWARD_TYPE_LABELS: Record<string, string> = {
  percentage: "Percentage",
  fixed: "Fixed Amount",
  free_product: "Free Product",
  free_shipping: "Free Shipping",
  none: "No Win",
};

export function CampaignsTab({ onChanged }: { onChanged?: () => void }) {
  const [campaigns, setCampaigns] = useState<CampaignListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<(ISpinCampaign & { id: string }) | null>(
    null,
  );
  const [deleting, setDeleting] = useState<CampaignListItem | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setCampaigns(await getCampaigns());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load campaigns",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleToggleStatus = async (campaign: CampaignListItem) => {
    const nextStatus = campaign.status === "active" ? "inactive" : "active";
    setTogglingId(campaign.id);
    try {
      await updateCampaign(campaign.id, { status: nextStatus });
      toast.success(
        nextStatus === "active"
          ? "Campaign is now live"
          : "Campaign deactivated",
      );
      await load();
      onChanged?.();
    } catch (err) {
      // Surfaces the server's guard messages (e.g. "needs 2 segments").
      toast.error(
        err instanceof Error ? err.message : "Failed to update campaign",
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteCampaign(deleting.id);
      toast.success("Campaign deleted");
      setDeleting(null);
      await load();
      onChanged?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete campaign",
      );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Campaigns</h2>
          <p className="text-xs text-muted-foreground">
            Only one campaign runs at a time. Activating one deactivates the rest.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </Button>
      </div>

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

      {campaigns.length === 0 && !error ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-sm text-muted-foreground">
              No Spin &amp; Win campaigns yet. Create one to get started.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {campaigns.map((campaign) => (
            <CampaignRow
              key={campaign.id}
              campaign={campaign}
              isExpanded={expandedId === campaign.id}
              isToggling={togglingId === campaign.id}
              onToggleExpand={() =>
                setExpandedId((current) =>
                  current === campaign.id ? null : campaign.id,
                )
              }
              onToggleStatus={() => handleToggleStatus(campaign)}
              onEdit={async () => {
                const { campaign: full } = await getCampaign(campaign.id);
                setEditing(full);
                setFormOpen(true);
              }}
              onDelete={() => setDeleting(campaign)}
              onSegmentsChanged={() => {
                void load();
                onChanged?.();
              }}
            />
          ))}
        </div>
      )}

      <CampaignFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        campaign={editing}
        onSaved={() => {
          void load();
          onChanged?.();
        }}
      />

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this campaign?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.name}&rdquo; and all of its reward segments will
              be removed. Campaigns that already have recorded spins cannot be
              deleted — deactivate them instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ── One campaign, with its collapsible segment manager ────────

function CampaignRow({
  campaign,
  isExpanded,
  isToggling,
  onToggleExpand,
  onToggleStatus,
  onEdit,
  onDelete,
  onSegmentsChanged,
}: {
  campaign: CampaignListItem;
  isExpanded: boolean;
  isToggling: boolean;
  onToggleExpand: () => void;
  onToggleStatus: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSegmentsChanged: () => void;
}) {
  const isActive = campaign.status === "active";

  return (
    <Card className={isActive ? "border-primary/50" : undefined}>
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center justify-between gap-3 text-base">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-semibold">{campaign.name}</span>
            <Badge
              className={
                isActive
                  ? "border-green-200 bg-green-100 text-green-800"
                  : "border-gray-200 bg-gray-100 text-gray-700"
              }
            >
              {isActive ? "Active" : "Inactive"}
            </Badge>
            <Badge variant="outline" className="text-[11px]">
              {campaign.reward_count} segment
              {campaign.reward_count === 1 ? "" : "s"}
            </Badge>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="mr-2 flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Live</span>
              <Switch
                checked={isActive}
                disabled={isToggling}
                onCheckedChange={onToggleStatus}
              />
            </div>
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Settings2 className="h-3.5 w-3.5" />
              Configure
            </Button>
            <Button variant="ghost" size="sm" onClick={onToggleExpand}>
              {isExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              Segments
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDelete}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardTitle>

        {campaign.description && (
          <p className="text-xs text-muted-foreground">{campaign.description}</p>
        )}
      </CardHeader>

      {isExpanded && (
        <CardContent className="border-t pt-4">
          <SegmentManager
            campaignId={campaign.id}
            onChanged={onSegmentsChanged}
          />
        </CardContent>
      )}
    </Card>
  );
}

// ── Segment list for one campaign ─────────────────────────────

function SegmentManager({
  campaignId,
  onChanged,
}: {
  campaignId: string;
  onChanged: () => void;
}) {
  const [segments, setSegments] = useState<RewardSegment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RewardSegment | null>(null);
  const [deleting, setDeleting] = useState<RewardSegment | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const { rewards } = await getCampaign(campaignId);
      setSegments(rewards);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load segments",
      );
    } finally {
      setIsLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Weights are relative, so the real odds depend on the total.
  const totalWeight = useMemo(
    () =>
      segments
        .filter((s) => s.is_active)
        .reduce((sum, s) => sum + (s.probability_weight || 0), 0),
    [segments],
  );

  // Surfaced here rather than only on activation, so the gap is obvious
  // while the admin is still in the segment list.
  const imageError = useMemo(
    () => getSegmentImageError(getSegmentImageCoverage(segments)),
    [segments],
  );

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteReward(deleting.id);
      toast.success("Segment removed");
      setDeleting(null);
      await load();
      onChanged();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete segment",
      );
    }
  };

  if (isLoading) {
    return <Skeleton className="h-32 w-full" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {segments.length === 0
            ? "Add at least 2 segments before this campaign can go live."
            : `Total active weight: ${totalWeight} — each segment's chance is its weight ÷ ${totalWeight || 1}.`}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Segment
        </Button>
      </div>

      {imageError && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{imageError}</span>
        </div>
      )}

      {segments.length > 0 && (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Segment</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Min Order</TableHead>
                <TableHead>Chance</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {segments.map((segment) => (
                <TableRow key={segment.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor: segment.segment_color || "#94a3b8",
                        }}
                      />
                      {segment.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={segment.image_url}
                          alt=""
                          className="h-7 w-7 shrink-0 rounded border bg-muted object-contain"
                        />
                      ) : (
                        <span
                          title="No image"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-dashed text-muted-foreground"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                        </span>
                      )}
                      <span className="font-medium">{segment.label}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {REWARD_TYPE_LABELS[segment.reward_type] ||
                      segment.reward_type}
                  </TableCell>
                  <TableCell className="text-sm">
                    {formatSegmentValue(segment)}
                  </TableCell>
                  <TableCell className="text-sm">
                    {segment.min_order_value > 0
                      ? `৳${segment.min_order_value.toLocaleString()}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {segment.is_active && totalWeight > 0
                      ? `${Math.round((segment.probability_weight / totalWeight) * 100)}%`
                      : "—"}
                    <span className="ml-1 text-[11px] text-muted-foreground">
                      (w {segment.probability_weight})
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">
                    {segment.remaining_quantity === null ? (
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <InfinityIcon className="h-3.5 w-3.5" />
                        Unlimited
                      </span>
                    ) : (
                      <span
                        className={
                          segment.remaining_quantity === 0
                            ? "font-medium text-red-600"
                            : ""
                        }
                      >
                        {segment.remaining_quantity} / {segment.total_quantity}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={
                        segment.is_active
                          ? "border-green-200 bg-green-100 text-green-800"
                          : "border-gray-200 bg-gray-100 text-gray-700"
                      }
                    >
                      {segment.is_active ? "Active" : "Off"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditing(segment);
                          setDialogOpen(true);
                        }}
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleting(segment)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <RewardSegmentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        campaignId={campaignId}
        segment={editing}
        nextSortOrder={segments.length}
        otherSegments={segments.filter((s) => s.id !== editing?.id)}
        onSaved={() => {
          void load();
          onChanged();
        }}
      />

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this segment?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.label}&rdquo; will be removed from the wheel.
              Segments that have already issued rewards cannot be deleted —
              deactivate them instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function formatSegmentValue(segment: RewardSegment): string {
  switch (segment.reward_type) {
    case "percentage":
      return segment.max_discount_amount > 0
        ? `${segment.discount_percentage}% (max ৳${segment.max_discount_amount})`
        : `${segment.discount_percentage}%`;
    case "fixed":
      return `৳${segment.discount_amount.toLocaleString()}`;
    case "free_product": {
      const title =
        typeof segment.product_id === "object" && segment.product_id
          ? (segment.product_id as any).title
          : "Product";
      return `${title} × ${segment.free_product_quantity}`;
    }
    case "free_shipping":
      return "Free delivery";
    default:
      return "—";
  }
}
