"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  useOrderStatusStore,
  getOrderStatusErrorMessage,
} from "@/store/order-status-store";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Label } from "@/components/ui/label";
import { OrderStatusDialog } from "./OrderStatusDialog";
import type { IOrderStatus } from "../types/orderStatusTypes";
import type {
  RegistryStatusConfig,
} from "@/features/admin/generalSettings/orderStatus/lib/orderStatusShared";

// ═══════════════════════════════════════════════════════════════
// ORDER STATUS SECTION — Settings → General → Order Settings card
// ═══════════════════════════════════════════════════════════════
// Lists custom statuses with live usage counts, active toggles, and a
// create/edit dialog. Built-ins are shown in a collapsed read-only
// reference list so the client sees the full picture (plan §5).
// Gated by SETTINGS.ORDER_STATUS (masteradmin/superadmin bypass).

const ACTS_AS_LABELS: Record<string, string> = {
  pending: "Pending-like",
  processing: "Processing-like",
  in_courier: "In Courier",
  delivered: "Delivered-like",
  completed: "Completed-like",
  cancelled: "Cancelled-like",
  returned: "Returned-like",
  hold: "Hold-like",
  other: "Other",
};

export function OrderStatusSection() {
  return (
    <AccessWrapperNew permissionCode={PERMISSIONS.SETTINGS.ORDER_STATUS}>
      <OrderStatusSectionInner />
    </AccessWrapperNew>
  );
}

function OrderStatusSectionInner() {
  const customStatuses = useOrderStatusStore((s) => s.customStatuses);
  const customListLoading = useOrderStatusStore((s) => s.customListLoading);
  const customListError = useOrderStatusStore((s) => s.customListError);
  const fetchCustomStatuses = useOrderStatusStore((s) => s.fetchCustomStatuses);
  const updateOrderStatus = useOrderStatusStore((s) => s.updateOrderStatus);
  const deleteOrderStatus = useOrderStatusStore((s) => s.deleteOrderStatus);
  const { statuses: activeStatuses } = useOrderStatuses();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<IOrderStatus | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    void fetchCustomStatuses();
  }, [fetchCustomStatuses]);

  const handleToggleActive = async (status: IOrderStatus) => {
    setTogglingId(status._id ?? null);
    try {
      await updateOrderStatus(status._id!, {
        is_active: !status.is_active,
      });
      toast.success(
        `Status ${status.is_active ? "deactivated" : "activated"}.`
      );
    } catch (err) {
      toast.error(getOrderStatusErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (status: IOrderStatus) => {
    if (!confirm(
      `Delete "${status.name}" permanently?\n\n` +
        "This is only possible while no orders use this status. " +
        "To retire a status that has orders, deactivate it instead."
    )) {
      return;
    }
    try {
      await deleteOrderStatus(status._id!);
      toast.success(`Status "${status.name}" deleted.`);
    } catch (err) {
      toast.error(getOrderStatusErrorMessage(err));
    }
  };

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (status: IOrderStatus) => {
    setEditing(status);
    setDialogOpen(true);
  };

  return (
    <Card className="bg-slate-50">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Order Statuses</CardTitle>
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-1 h-4 w-4" />
          Add Status
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {customListError && (
          <p className="text-sm text-red-600">{customListError}</p>
        )}

        {customListLoading && customStatuses.length === 0 ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading statuses…
          </div>
        ) : customStatuses.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            No custom statuses yet. Add one to extend the built-in workflow —
            it will appear in tabs, filters, and update dropdowns.
          </p>
        ) : (
          <div className="rounded-md border bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Behaves Like</TableHead>
                  <TableHead>Sort</TableHead>
                  <TableHead>Orders</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customStatuses.map((status) => (
                  <TableRow key={status._id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-3 w-3 rounded-full"
                          style={{ backgroundColor: status.color }}
                        />
                        <span className="font-medium">
                          {status.icon ? `${status.icon} ` : ""}
                          {status.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                        {status.slug}
                      </code>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {ACTS_AS_LABELS[status.acts_as] ?? status.acts_as}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {status.sort_order}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {status.usage_count}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={status.is_active}
                        disabled={togglingId === status._id}
                        onCheckedChange={() => handleToggleActive(status)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(status)}
                          aria-label={`Edit ${status.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={(status.usage_count ?? 0) > 0}
                          title={
                            (status.usage_count ?? 0) > 0
                              ? "Orders still use this status — deactivate it instead"
                              : undefined
                          }
                          onClick={() => handleDelete(status)}
                          aria-label={`Delete ${status.name}`}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <BuiltinStatusReference statuses={activeStatuses} />
      </CardContent>

      <OrderStatusDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
      />
    </Card>
  );
}

// Collapsed read-only list of built-in statuses so the client understands
// the full hierarchy (plan §5: "Built-in Statuses reference list").
function BuiltinStatusReference({
  statuses,
}: {
  statuses: RegistryStatusConfig[];
}) {
  const [open, setOpen] = useState(false);
  const builtins = statuses.filter((s) => !s.isCustom);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="rounded-md border bg-white">
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium"
          >
            Built-in statuses (reference)
            <ChevronDown
              className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="grid gap-2 border-t p-3 sm:grid-cols-2">
            {builtins.map((status) => (
              <div key={status.slug} className="flex items-start gap-2 text-sm">
                <span
                  className="mt-1 inline-block h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: status.color }}
                />
                <div>
                  <span className="font-medium">
                    {status.icon ? `${status.icon} ` : ""}
                    {status.label}
                  </span>
                  <span className="ml-1 text-xs text-muted-foreground">
                    ({status.slug}) · {ACTS_AS_LABELS[status.actsAs] ?? status.actsAs}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
