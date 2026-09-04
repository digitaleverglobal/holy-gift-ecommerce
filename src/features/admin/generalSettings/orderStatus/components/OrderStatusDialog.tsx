"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ACTS_AS_CATEGORIES,
  BLOCKED_ACTS_AS_FOR_CUSTOM,
  DEFAULT_AVAILABLE_FROM_BY_ACTS_AS,
  DEFAULT_TRANSITIONS_TO_BY_ACTS_AS,
  BUILTIN_ORDER_STATUSES,
  type ActsAsCategory,
} from "@/features/admin/orders/constants/order-constants";
import {
  useOrderStatusStore,
  getOrderStatusErrorMessage,
} from "@/store/order-status-store";
import { slugifyStatusName } from "@/features/admin/generalSettings/orderStatus/lib/orderStatusShared";
import type { IOrderStatus } from "../types/orderStatusTypes";
import type {
  RegistryStatusConfig,
} from "@/features/admin/generalSettings/orderStatus/lib/orderStatusShared";

// ═══════════════════════════════════════════════════════════════
// ORDER STATUS DIALOG — create/edit a custom status (plan §5)
// ═══════════════════════════════════════════════════════════════
// Fields: name, slug (auto/immutable), color, icon, acts_as (in_courier
// blocked), available_from / transitions_to multi-selects (pre-filled from
// acts_as smart defaults), sort order, active toggle.

const LABELS_BY_ACTS_AS: Record<ActsAsCategory, string> = {
  pending: "Pending-like (open orders)",
  processing: "Processing-like (open orders)",
  in_courier: "In Courier (blocked for custom statuses)",
  delivered: "Delivered-like",
  completed: "Completed-like (terminal — auto-pay + completed SMS)",
  cancelled: "Cancelled-like",
  returned: "Returned-like (restores stock)",
  hold: "Hold-like (follow-up)",
  other: "Other (no side effects)",
};

// Visual family = built-in palette so customs blend with core statuses
const COLOR_PALETTE: string[] = Array.from(
  new Set(BUILTIN_ORDER_STATUSES.map((s) => s.color))
);

interface OrderStatusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null → create mode */
  editing: IOrderStatus | null;
}

export function OrderStatusDialog({
  open,
  onOpenChange,
  editing,
}: OrderStatusDialogProps) {
  const registryStatuses = useOrderStatusStore((s) => s.statuses);
  const createOrderStatus = useOrderStatusStore((s) => s.createOrderStatus);
  const updateOrderStatus = useOrderStatusStore((s) => s.updateOrderStatus);

  const [name, setName] = useState("");
  const [color, setColor] = useState("#6366F1");
  const [icon, setIcon] = useState("");
  const [actsAs, setActsAs] = useState<ActsAsCategory>("pending");
  const [availableFrom, setAvailableFrom] = useState<string[]>([]);
  const [transitionsTo, setTransitionsTo] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState(100);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Reset/fill the form when the dialog opens
  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setColor(editing.color);
      setIcon(editing.icon ?? "");
      setActsAs(editing.acts_as);
      setAvailableFrom(editing.available_from);
      setTransitionsTo(editing.transitions_to);
      setSortOrder(editing.sort_order);
      setIsActive(editing.is_active);
    } else {
      setName("");
      setColor("#6366F1");
      setIcon("");
      setActsAs("pending");
      setAvailableFrom([...(DEFAULT_AVAILABLE_FROM_BY_ACTS_AS.pending ?? [])]);
      setTransitionsTo([...(DEFAULT_TRANSITIONS_TO_BY_ACTS_AS.pending ?? [])]);
      setSortOrder(100);
      setIsActive(true);
    }
  }, [open, editing]);

  // Smart defaults when the behavior changes (create mode only)
  const handleActsAsChange = (value: string) => {
    setActsAs(value as ActsAsCategory);
    if (!editing) {
      setAvailableFrom([...(DEFAULT_AVAILABLE_FROM_BY_ACTS_AS[value as ActsAsCategory] ?? [])]);
      setTransitionsTo([...(DEFAULT_TRANSITIONS_TO_BY_ACTS_AS[value as ActsAsCategory] ?? [])]);
    }
  };

  const toggleFrom = (slug: string) =>
    setAvailableFrom((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );

  const toggleTo = (slug: string) =>
    setTransitionsTo((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );

  // Slug is server-generated from the name; preview what will be stored
  const slugPreview = useMemo(() => slugifyStatusName(name || ""), [name]);

  // Options for the transition multi-selects: active built-ins + customs
  const options = registryStatuses
    .filter((s) => s.isActive && s.slug !== editing?.slug)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const actsAsOptions = ACTS_AS_CATEGORIES.filter(
    (category) => !BLOCKED_ACTS_AS_FOR_CUSTOM.includes(category)
  );

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error("Status name is required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        color,
        icon: icon.trim() || undefined,
        acts_as: actsAs,
        available_from: availableFrom.filter((s) => s !== editing?.slug),
        transitions_to: transitionsTo,
        sort_order: Number(sortOrder) || 0,
        is_active: isActive,
      };
      if (editing) {
        await updateOrderStatus(editing._id!, payload);
        toast.success("Order status updated.");
      } else {
        await createOrderStatus(payload);
        toast.success("Order status created.");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(getOrderStatusErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? `Edit "${editing.name}"` : "Add Order Status"}
          </DialogTitle>
          <DialogDescription>
            Custom statuses behave like the built-in status they are based on.
            The slug is stored on orders and cannot change after create.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {/* Name + slug preview */}
          <div className="grid gap-2">
            <Label htmlFor="status-name">Status Name</Label>
            <Input
              id="status-name"
              placeholder="e.g. Waiting for Pickup"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
            />
            {name.trim() ? (
              <p className="text-xs text-muted-foreground">
                Slug (stored on orders):{" "}
                <span className="font-mono">{slugPreview}</span>
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                A URL-safe slug is generated from the name automatically.
              </p>
            )}
            {editing && (
              <p className="text-xs text-muted-foreground">
                Current slug:{" "}
                <span className="font-mono">{editing.slug}</span> (immutable)
              </p>
            )}
          </div>

          {/* Color + icon */}
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Color</Label>
              <div className="flex flex-wrap items-center gap-1.5">
                {COLOR_PALETTE.map((paletteColor) => (
                  <button
                    key={paletteColor}
                    type="button"
                    aria-label={`Use color ${paletteColor}`}
                    onClick={() => setColor(paletteColor)}
                    className={`h-7 w-7 rounded-full border-2 ${
                      color.toLowerCase() === paletteColor.toLowerCase()
                        ? "border-foreground"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: paletteColor }}
                  />
                ))}
                <label className="ml-1 flex cursor-pointer items-center gap-1 text-xs text-muted-foreground">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-7 w-7 cursor-pointer rounded border"
                    aria-label="Custom color"
                  />
                  custom
                </label>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status-icon">Icon (optional)</Label>
              <Input
                id="status-icon"
                placeholder="Emoji, e.g. 🚚"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                maxLength={8}
              />
            </div>
          </div>

          {/* Behavior (acts_as) */}
          <div className="grid gap-2">
            <Label>Behaves Like (acts as)</Label>
            <Select value={actsAs} onValueChange={handleActsAsChange}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select behavior" />
              </SelectTrigger>
              <SelectContent>
                {actsAsOptions.map((category) => (
                  <SelectItem key={category} value={category}>
                    {LABELS_BY_ACTS_AS[category]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              In Courier behavior is reserved for the automated Steadfast flow
              (stock double-reduction protection) and is not offered.
            </p>
          </div>

          {/* Transitions */}
          <div className="grid grid-cols-2 gap-4">
            <MultiSelectGroup
              title="Available From"
              hint="Which current statuses can move INTO this status"
              options={options}
              selected={availableFrom}
              onToggle={toggleFrom}
            />
            <MultiSelectGroup
              title="Can Move To"
              hint="Which statuses this status can move to"
              options={options}
              selected={transitionsTo}
              onToggle={toggleTo}
            />
          </div>

          {/* Sort + active */}
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="status-sort">Sort Order</Label>
              <Input
                id="status-sort"
                type="number"
                min={0}
                max={9999}
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(e.target.value === "" ? 0 : Number(e.target.value))
                }
              />
              <p className="text-xs text-muted-foreground">
                Lower appears first in tabs and dropdowns.
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status-active">Active</Label>
              <div className="flex h-10 items-center">
                <Switch
                  id="status-active"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : editing ? (
              "Save Changes"
            ) : (
              "Create Status"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Checkable list used for available_from / transitions_to
type RegistryStatusConfigLike = Pick<
  RegistryStatusConfig,
  "slug" | "label" | "color"
>;
function MultiSelectGroup({
  title,
  hint,
  options,
  selected,
  onToggle,
}: {
  title: string;
  hint: string;
  options: RegistryStatusConfigLike[];
  selected: string[];
  onToggle: (slug: string) => void;
}) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-sm font-medium">{title}</p>
      <p className="mb-2 text-xs text-muted-foreground">{hint}</p>
      <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
        {options.map((option) => (
          <label
            key={option.slug}
            className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 hover:bg-accent"
          >
            <Checkbox
              checked={selected.includes(option.slug)}
              onCheckedChange={() => onToggle(option.slug)}
            />
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: option.color }}
            />
            <span className="text-sm">{option.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
