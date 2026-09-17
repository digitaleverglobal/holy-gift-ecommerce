"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImageIcon, Loader2, Search, Upload, X } from "lucide-react";
import { toast } from "sonner";
import {
  createReward,
  updateReward,
  uploadSegmentImage,
} from "../lib/api/spinAndWinApi";
import type { RewardSegment } from "../lib/api/spinAndWinApi";
import { getSegmentImageCoverage } from "../lib/segmentImages";
import type { SpinRewardType } from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// REWARD SEGMENT FORM
// ═══════════════════════════════════════════════════════════════
// Fields shown depend on the reward type, so the admin only ever sees
// the inputs that actually matter for what they're configuring.

const REWARD_TYPE_LABELS: Record<SpinRewardType, string> = {
  percentage: "Percentage Discount",
  fixed: "Fixed Amount Discount",
  free_product: "Free Product",
  free_shipping: "Free Shipping",
  none: "Better Luck Next Time",
};

const SEGMENT_COLORS = [
  "#F97316",
  "#1E293B",
  "#FACC15",
  "#0F766E",
  "#EF4444",
  "#6366F1",
  "#EC4899",
  "#15803D",
];

interface SegmentFormState {
  label: string;
  reward_type: SpinRewardType;
  discount_percentage: number;
  max_discount_amount: number;
  discount_amount: number;
  min_order_value: number;
  product_id: string;
  free_product_quantity: number;
  probability_weight: number;
  total_quantity: string; // "" means unlimited
  validity_hours: number;
  segment_color: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
}

const EMPTY: SegmentFormState = {
  label: "",
  reward_type: "fixed",
  discount_percentage: 0,
  max_discount_amount: 0,
  discount_amount: 0,
  min_order_value: 0,
  product_id: "",
  free_product_quantity: 1,
  probability_weight: 10,
  total_quantity: "",
  validity_hours: 0,
  segment_color: SEGMENT_COLORS[0],
  image_url: "",
  sort_order: 0,
  is_active: true,
};

interface ProductOption {
  _id: string;
  title: string;
}

interface RewardSegmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaignId: string;
  segment?: RewardSegment | null;
  /** Used to default `sort_order` for a new segment. */
  nextSortOrder: number;
  /**
   * The campaign's other segments, so the form can say whether an image
   * is expected here. Advisory only — the hard gate is activation.
   */
  otherSegments?: RewardSegment[];
  onSaved: () => void;
}

export function RewardSegmentDialog({
  open,
  onOpenChange,
  campaignId,
  segment,
  nextSortOrder,
  otherSegments = [],
  onSaved,
}: RewardSegmentDialogProps) {
  const [form, setForm] = useState<SegmentFormState>(EMPTY);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [productQuery, setProductQuery] = useState("");
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);
  const isEditing = Boolean(segment);

  useEffect(() => {
    if (!open) return;

    if (segment) {
      const productId =
        typeof segment.product_id === "object" && segment.product_id
          ? String((segment.product_id as any)._id)
          : segment.product_id
            ? String(segment.product_id)
            : "";

      setForm({
        label: segment.label || "",
        reward_type: segment.reward_type,
        discount_percentage: segment.discount_percentage || 0,
        max_discount_amount: segment.max_discount_amount || 0,
        discount_amount: segment.discount_amount || 0,
        min_order_value: segment.min_order_value || 0,
        product_id: productId,
        free_product_quantity: segment.free_product_quantity || 1,
        probability_weight: segment.probability_weight ?? 10,
        total_quantity:
          segment.total_quantity === null || segment.total_quantity === undefined
            ? ""
            : String(segment.total_quantity),
        validity_hours: segment.validity_hours || 0,
        segment_color: segment.segment_color || SEGMENT_COLORS[0],
        image_url: segment.image_url || "",
        sort_order: segment.sort_order ?? 0,
        is_active: segment.is_active ?? true,
      });

      // Seed the picker so the current product has a visible name.
      if (typeof segment.product_id === "object" && segment.product_id) {
        setProducts([
          {
            _id: String((segment.product_id as any)._id),
            title: (segment.product_id as any).title || "Selected product",
          },
        ]);
      }
    } else {
      setForm({
        ...EMPTY,
        sort_order: nextSortOrder,
        segment_color: SEGMENT_COLORS[nextSortOrder % SEGMENT_COLORS.length],
      });
      setProducts([]);
    }
    setProductQuery("");
  }, [open, segment, nextSortOrder]);

  // Product lookup for the free-product type.
  // Runs with an empty query too, so the dropdown is populated as soon as
  // the type is selected rather than staying empty until someone types.
  useEffect(() => {
    if (!open || form.reward_type !== "free_product") return;

    const query = productQuery.trim();
    const controller = new AbortController();

    const timer = setTimeout(
      async () => {
        setLoadingProducts(true);
        setProductError(null);
        try {
          const params = new URLSearchParams({
            status: "active",
            limit: "50",
          });
          if (query.length >= 2) params.set("search", query);

          const response = await fetch(
            `/api/admin/products?${params.toString()}`,
            { signal: controller.signal },
          );
          const json = await response.json();

          if (!response.ok || json?.success === false) {
            throw new Error(
              json?.error?.message || "Could not load products",
            );
          }

          const list: ProductOption[] = json?.data?.products || [];
          setProducts((previous) => {
            // Keep the currently selected product in the list even when it
            // falls outside the latest search results.
            const selected = previous.find((p) => p._id === form.product_id);
            if (selected && !list.some((p) => p._id === selected._id)) {
              return [selected, ...list];
            }
            return list;
          });
        } catch (error) {
          if (!(error instanceof DOMException && error.name === "AbortError")) {
            setProducts([]);
            setProductError(
              error instanceof Error
                ? error.message
                : "Could not load products",
            );
          }
        } finally {
          setLoadingProducts(false);
        }
      },
      query.length >= 2 ? 400 : 0,
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [productQuery, form.reward_type, form.product_id, open]);

  const set = <K extends keyof SegmentFormState>(
    key: K,
    value: SegmentFormState[K],
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  // A wheel is illustrated or it isn't, so what the siblings already
  // carry decides whether this segment needs artwork too.
  const siblingCoverage = useMemo(
    () => getSegmentImageCoverage(otherSegments),
    [otherSegments],
  );

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    // Reset immediately so re-picking the same file still fires onChange.
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Invalid file type. Please select an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size exceeds 5MB limit");
      return;
    }

    setIsUploadingImage(true);
    try {
      set("image_url", await uploadSegmentImage(file));
      toast.success("Segment image uploaded");
    } catch (error) {
      console.error("Segment image upload failed:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to upload image",
      );
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!form.label.trim()) {
      toast.error("Segment label is required");
      return;
    }
    if (form.reward_type === "percentage" && form.discount_percentage <= 0) {
      toast.error("Enter a discount percentage above 0");
      return;
    }
    if (form.reward_type === "fixed" && form.discount_amount <= 0) {
      toast.error("Enter a discount amount above 0");
      return;
    }
    if (form.reward_type === "free_product" && !form.product_id) {
      toast.error("Select the product to give away");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        label: form.label.trim(),
        reward_type: form.reward_type,
        discount_percentage: form.discount_percentage,
        max_discount_amount: form.max_discount_amount,
        discount_amount: form.discount_amount,
        min_order_value: form.min_order_value,
        product_id: form.reward_type === "free_product" ? form.product_id : null,
        free_product_quantity: form.free_product_quantity,
        probability_weight: form.probability_weight,
        total_quantity:
          form.total_quantity.trim() === ""
            ? null
            : Number(form.total_quantity),
        validity_hours: form.validity_hours,
        segment_color: form.segment_color,
        image_url: form.image_url,
        sort_order: form.sort_order,
        is_active: form.is_active,
      };

      if (isEditing && segment) {
        await updateReward(segment.id, payload as any);
        toast.success("Segment updated");
      } else {
        await createReward(campaignId, payload as any);
        toast.success("Segment added");
      }

      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save segment",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const showDiscountFields =
    form.reward_type === "percentage" || form.reward_type === "fixed";
  const isNonWinning = form.reward_type === "none";

  const hasImage = Boolean(form.image_url.trim());
  const imageHint = (() => {
    if (siblingCoverage.total === 0) return null;
    if (!hasImage && siblingCoverage.isComplete) {
      return siblingCoverage.total === 1
        ? "The other active segment already has an image. Add one here too, or the campaign can't go live."
        : `The other ${siblingCoverage.total} active segments already have an image. Add one here too, or the campaign can't go live.`;
    }
    if (hasImage && siblingCoverage.missing.length > 0) {
      const count = siblingCoverage.missing.length;
      return `${count} other active segment${count === 1 ? "" : "s"} still ${count === 1 ? "needs" : "need"} an image. Every segment must have one before the campaign can go live.`;
    }
    return null;
  })();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Reward Segment" : "Add Reward Segment"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">
                Reward Type <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.reward_type}
                onValueChange={(v) => set("reward_type", v as SpinRewardType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(REWARD_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">
                Wheel Label <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.label}
                onChange={(e) => set("label", e.target.value)}
                placeholder={
                  form.reward_type === "none" ? "Better Luck!" : "৳50 OFF"
                }
                maxLength={60}
                required
              />
            </div>
          </div>

          {/* Discount configuration */}
          {showDiscountFields && (
            <div className="grid gap-4 rounded-lg border bg-muted/30 p-3 md:grid-cols-2">
              {form.reward_type === "percentage" ? (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Discount Percentage (%)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={form.discount_percentage}
                      onChange={(e) =>
                        set("discount_percentage", Number(e.target.value))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Maximum Discount (৳)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={form.max_discount_amount}
                      onChange={(e) =>
                        set("max_discount_amount", Number(e.target.value))
                      }
                    />
                    <p className="text-[11px] text-muted-foreground">
                      0 = no cap.
                    </p>
                  </div>
                </>
              ) : (
                <div className="space-y-1.5">
                  <Label className="text-xs">Discount Amount (৳)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.discount_amount}
                    onChange={(e) =>
                      set("discount_amount", Number(e.target.value))
                    }
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs">Minimum Order Value (৳)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.min_order_value}
                  onChange={(e) =>
                    set("min_order_value", Number(e.target.value))
                  }
                />
                <p className="text-[11px] text-muted-foreground">
                  0 = applies to any order.
                </p>
              </div>
            </div>
          )}

          {/* Free product configuration */}
          {form.reward_type === "free_product" && (
            <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Filter Products</Label>
                <div className="relative">
                  <Search className="absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Type to narrow the list (optional)"
                    className="pl-8"
                  />
                  {loadingProducts && (
                    <Loader2 className="absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">
                  Selected Product <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={form.product_id || undefined}
                  onValueChange={(v) => set("product_id", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a product" />
                  </SelectTrigger>
                  <SelectContent>
                    {loadingProducts && products.length === 0 ? (
                      <SelectItem value="__loading" disabled>
                        Loading products...
                      </SelectItem>
                    ) : products.length === 0 ? (
                      <SelectItem value="__none" disabled>
                        {productError || "No active products found"}
                      </SelectItem>
                    ) : (
                      products.map((product) => (
                        <SelectItem key={product._id} value={product._id}>
                          {product.title}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {productError && (
                  <p className="text-[11px] text-destructive">{productError}</p>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Free Quantity</Label>
                  <Input
                    type="number"
                    min={1}
                    value={form.free_product_quantity}
                    onChange={(e) =>
                      set("free_product_quantity", Number(e.target.value))
                    }
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Units made free. Extra copies stay payable.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Minimum Order Value (৳)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.min_order_value}
                    onChange={(e) =>
                      set("min_order_value", Number(e.target.value))
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {/* Probability + inventory */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">
                Probability Weight <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                min={0}
                step="0.1"
                value={form.probability_weight}
                onChange={(e) =>
                  set("probability_weight", Number(e.target.value))
                }
              />
              <p className="text-[11px] text-muted-foreground">
                Relative chance vs other segments. 0 = never selected.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Total Quantity</Label>
              <Input
                type="number"
                min={0}
                value={form.total_quantity}
                onChange={(e) => set("total_quantity", e.target.value)}
                placeholder="Leave empty for unlimited"
                disabled={isNonWinning}
              />
              <p className="text-[11px] text-muted-foreground">
                {isNonWinning
                  ? "Non-winning segments are always unlimited."
                  : "Empty = unlimited. Sold-out segments stop being drawn."}
              </p>
            </div>
          </div>

          {!isNonWinning && (
            <div className="space-y-1.5">
              <Label className="text-xs">Reward Validity (hours)</Label>
              <Input
                type="number"
                min={0}
                value={form.validity_hours}
                onChange={(e) => set("validity_hours", Number(e.target.value))}
              />
              <p className="text-[11px] text-muted-foreground">
                0 = use the campaign default.
              </p>
            </div>
          )}

          {/* Segment artwork */}
          <div className="space-y-2 rounded-lg border p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <Label className="text-xs">Segment Image</Label>
                <p className="text-[11px] text-muted-foreground">
                  Shown on the wheel&apos;s inner rim, below the label. PNG
                  with a transparent background works best. Max 5MB.
                </p>
              </div>
              {hasImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.image_url}
                  alt="Segment artwork preview"
                  className="h-14 w-14 shrink-0 rounded-md border bg-muted object-contain"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-dashed">
                  <ImageIcon className="h-5 w-5 text-muted-foreground" />
                </div>
              )}
            </div>

            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploadingImage}
                onClick={() => imageInputRef.current?.click()}
              >
                {isUploadingImage ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="mr-1.5 h-3.5 w-3.5" />
                    {hasImage ? "Replace Image" : "Upload Image"}
                  </>
                )}
              </Button>
              {hasImage && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => set("image_url", "")}
                >
                  <X className="mr-1.5 h-3.5 w-3.5" />
                  Remove
                </Button>
              )}
            </div>

            {imageHint && (
              <p className="text-[11px] text-amber-700">{imageHint}</p>
            )}
          </div>

          {/* Appearance */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Segment Colour</Label>
              <div className="flex flex-wrap gap-2 pt-1">
                {SEGMENT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => set("segment_color", color)}
                    aria-label={`Colour ${color}`}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      form.segment_color === color
                        ? "scale-110 border-foreground"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Display Order</Label>
              <Input
                type="number"
                min={0}
                value={form.sort_order}
                onChange={(e) => set("sort_order", Number(e.target.value))}
              />
              <p className="text-[11px] text-muted-foreground">
                Lower numbers appear first on the wheel.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Active</p>
              <p className="text-xs text-muted-foreground">
                Inactive segments are removed from the wheel.
              </p>
            </div>
            <Switch
              checked={form.is_active}
              onCheckedChange={(v) => set("is_active", v)}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : isEditing ? "Save Changes" : "Add Segment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
