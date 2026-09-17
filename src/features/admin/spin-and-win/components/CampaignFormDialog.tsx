"use client";

import { useEffect, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { createCampaign, updateCampaign } from "../lib/api/spinAndWinApi";
import { ProductMultiSelect } from "./ProductMultiSelect";
import type { ISpinCampaign } from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// CAMPAIGN FORM — every Spin & Win setting lives here
// ═══════════════════════════════════════════════════════════════
// Grouped to mirror the admin's mental model: General, Display,
// Eligibility, Spin limits, Checkout.

type CampaignFormState = {
  name: string;
  description: string;
  start_at: string;
  end_at: string;
  display_badge: string;
  display_title: string;
  display_subtitle: string;
  terms: string;
  auto_open: boolean;
  open_delay_seconds: number;
  page_target: string;
  /** Slugs of the products the wheel is limited to. Empty = all. */
  target_product_slugs: string[];
  display_frequency: string;
  display_period_hours: number;
  reopen_after_close: boolean;
  show_on_mobile: boolean;
  show_on_desktop: boolean;
  audience: string;
  min_previous_orders: number;
  min_total_purchase: number;
  allow_guest_spin: boolean;
  max_spins_per_phone: number;
  max_spins_per_customer: number;
  max_spins_per_day: number;
  cooldown_hours: number;
  auto_apply: boolean;
  allow_coupon_stacking: boolean;
  reward_validity_hours: number;
};

const EMPTY_FORM: CampaignFormState = {
  name: "",
  description: "",
  start_at: "",
  end_at: "",
  display_badge: "🎁 Special Offer",
  display_title: "🎁 Spin & Win",
  display_subtitle:
    "Enter your name and mobile number to spin the wheel and win a reward!",
  terms: "",
  auto_open: true,
  open_delay_seconds: 5,
  page_target: "homepage",
  target_product_slugs: [],
  display_frequency: "once_per_session",
  display_period_hours: 24,
  reopen_after_close: false,
  show_on_mobile: true,
  show_on_desktop: true,
  audience: "everyone",
  min_previous_orders: 0,
  min_total_purchase: 0,
  allow_guest_spin: true,
  max_spins_per_phone: 1,
  max_spins_per_customer: 0,
  max_spins_per_day: 0,
  cooldown_hours: 0,
  auto_apply: true,
  allow_coupon_stacking: false,
  reward_validity_hours: 720,
};

/** `datetime-local` needs `YYYY-MM-DDTHH:mm` in local time. */
function toLocalInput(value?: Date | string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

interface CampaignFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign?: (ISpinCampaign & { id: string }) | null;
  onSaved: () => void;
}

export function CampaignFormDialog({
  open,
  onOpenChange,
  campaign,
  onSaved,
}: CampaignFormDialogProps) {
  const [form, setForm] = useState<CampaignFormState>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const isEditing = Boolean(campaign);

  useEffect(() => {
    if (!open) return;

    if (campaign) {
      setForm({
        name: campaign.name || "",
        description: campaign.description || "",
        start_at: toLocalInput(campaign.start_at),
        end_at: toLocalInput(campaign.end_at),
        display_badge: campaign.display_badge ?? EMPTY_FORM.display_badge,
        display_title: campaign.display_title || EMPTY_FORM.display_title,
        display_subtitle: campaign.display_subtitle || "",
        terms: campaign.terms || "",
        auto_open: campaign.auto_open ?? true,
        open_delay_seconds: campaign.open_delay_seconds ?? 5,
        page_target: campaign.page_target || "homepage",
        target_product_slugs: campaign.target_product_slugs || [],
        display_frequency: campaign.display_frequency || "once_per_session",
        display_period_hours: campaign.display_period_hours ?? 24,
        reopen_after_close: campaign.reopen_after_close ?? false,
        show_on_mobile: campaign.show_on_mobile ?? true,
        show_on_desktop: campaign.show_on_desktop ?? true,
        audience: campaign.audience || "everyone",
        min_previous_orders: campaign.min_previous_orders ?? 0,
        min_total_purchase: campaign.min_total_purchase ?? 0,
        allow_guest_spin: campaign.allow_guest_spin ?? true,
        max_spins_per_phone: campaign.max_spins_per_phone ?? 1,
        max_spins_per_customer: campaign.max_spins_per_customer ?? 0,
        max_spins_per_day: campaign.max_spins_per_day ?? 0,
        cooldown_hours: campaign.cooldown_hours ?? 0,
        auto_apply: campaign.auto_apply ?? true,
        allow_coupon_stacking: campaign.allow_coupon_stacking ?? false,
        reward_validity_hours: campaign.reward_validity_hours ?? 720,
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, campaign]);

  // Both product targets are narrowed by the same product selection.
  const isProductTarget =
    form.page_target === "product_details" ||
    form.page_target === "landing_page";

  const set = <K extends keyof CampaignFormState>(
    key: K,
    value: CampaignFormState[K],
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (form.name.trim().length < 2) {
      toast.error("Campaign name is required");
      return;
    }
    if (form.display_title.trim().length < 2) {
      toast.error("Display title is required");
      return;
    }
    if (form.start_at && form.end_at && form.start_at >= form.end_at) {
      toast.error("End date must be after the start date");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        ...form,
        description: form.description || undefined,
        display_badge: form.display_badge || undefined,
        display_subtitle: form.display_subtitle || undefined,
        terms: form.terms || undefined,
        start_at: form.start_at ? new Date(form.start_at).toISOString() : null,
        end_at: form.end_at ? new Date(form.end_at).toISOString() : null,
      };

      if (isEditing && campaign) {
        await updateCampaign(campaign.id, payload);
        toast.success("Campaign updated");
      } else {
        await createCampaign(payload);
        toast.success("Campaign created — add reward segments next");
      }

      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save campaign",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Campaign" : "Create Spin & Win Campaign"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ── General ───────────────────────────────────────── */}
          <Section title="General">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Campaign Name" required className="md:col-span-2">
                <Input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="Eid Lucky Spin"
                  required
                />
              </Field>
              <Field
                label="Internal Description"
                className="md:col-span-2"
                hint="Only visible to admins."
              >
                <Textarea
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  rows={2}
                  placeholder="Notes for your team..."
                />
              </Field>
              <Field label="Start Date" hint="Leave empty to start immediately.">
                <Input
                  type="datetime-local"
                  value={form.start_at}
                  onChange={(e) => set("start_at", e.target.value)}
                />
              </Field>
              <Field label="End Date" hint="Leave empty for no end date.">
                <Input
                  type="datetime-local"
                  value={form.end_at}
                  onChange={(e) => set("end_at", e.target.value)}
                />
              </Field>
            </div>
          </Section>

          <Separator />

          {/* ── Customer-facing copy ──────────────────────────── */}
          <Section
            title="Modal Content"
            description="What the customer reads in the Spin & Win popup."
          >
            <div className="grid gap-4">
              <Field
                label="Badge"
                hint="Small pill above the title. Leave empty to hide it."
              >
                <Input
                  value={form.display_badge}
                  onChange={(e) => set("display_badge", e.target.value)}
                  placeholder="🎁 বিশেষ অফার"
                  maxLength={40}
                />
              </Field>
              <Field label="Display Title" required>
                <Input
                  value={form.display_title}
                  onChange={(e) => set("display_title", e.target.value)}
                  placeholder="SPIN করুন ডিসকাউন্ট/গিফট জিতুন"
                  required
                />
              </Field>
              <Field label="Subtitle / Message">
                <Textarea
                  value={form.display_subtitle}
                  onChange={(e) => set("display_subtitle", e.target.value)}
                  rows={2}
                  placeholder="Spin & Win & Get Your Surprise Gift!"
                />
              </Field>
              <Field label="Terms & Conditions" hint="Shown under the spin button.">
                <Textarea
                  value={form.terms}
                  onChange={(e) => set("terms", e.target.value)}
                  rows={2}
                  placeholder="One spin per mobile number. Rewards cannot be exchanged for cash."
                />
              </Field>
            </div>
          </Section>

          <Separator />

          {/* ── Display behaviour ─────────────────────────────── */}
          <Section title="Display Settings">
            <div className="space-y-3">
              <ToggleRow
                label="Auto-open the modal"
                description="Opens on its own after the delay below."
                checked={form.auto_open}
                onChange={(v) => set("auto_open", v)}
              />
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Open After (seconds)">
                  <Input
                    type="number"
                    min={0}
                    max={600}
                    value={form.open_delay_seconds}
                    onChange={(e) =>
                      set("open_delay_seconds", Number(e.target.value))
                    }
                  />
                </Field>
                <Field label="Show On">
                  <Select
                    value={form.page_target}
                    onValueChange={(v) => set("page_target", v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="homepage">Homepage only</SelectItem>
                      <SelectItem value="all_pages">All pages</SelectItem>
                      <SelectItem value="product_details">
                        Product details page
                      </SelectItem>
                      <SelectItem value="landing_page">Landing page</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                {isProductTarget && (
                  <div className="md:col-span-2">
                    <Field label="Products">
                      <ProductMultiSelect
                        value={form.target_product_slugs}
                        onChange={(slugs) =>
                          set("target_product_slugs", slugs)
                        }
                      />
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {form.page_target === "product_details"
                          ? "Shows on /products/<slug>."
                          : "Shows on /product/<slug>."}{" "}
                        Leave empty to show on every product.
                      </p>
                    </Field>
                  </div>
                )}
                <Field label="Frequency">
                  <Select
                    value={form.display_frequency}
                    onValueChange={(v) => set("display_frequency", v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="every_visit">Every visit</SelectItem>
                      <SelectItem value="once_per_session">
                        Once per session
                      </SelectItem>
                      <SelectItem value="once_per_customer">
                        Once per visitor
                      </SelectItem>
                      <SelectItem value="once_per_period">
                        Once per period
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                {form.display_frequency === "once_per_period" && (
                  <Field label="Period (hours)">
                    <Input
                      type="number"
                      min={1}
                      value={form.display_period_hours}
                      onChange={(e) =>
                        set("display_period_hours", Number(e.target.value))
                      }
                    />
                  </Field>
                )}
              </div>
              <ToggleRow
                label="Show a re-open button after closing"
                description="Adds a floating Spin & Win button once dismissed."
                checked={form.reopen_after_close}
                onChange={(v) => set("reopen_after_close", v)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleRow
                  label="Show on mobile"
                  checked={form.show_on_mobile}
                  onChange={(v) => set("show_on_mobile", v)}
                />
                <ToggleRow
                  label="Show on desktop"
                  checked={form.show_on_desktop}
                  onChange={(v) => set("show_on_desktop", v)}
                />
              </div>
            </div>
          </Section>

          <Separator />

          {/* ── Eligibility ───────────────────────────────────── */}
          <Section title="Customer Eligibility">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Who can spin?" className="md:col-span-2">
                <Select
                  value={form.audience}
                  onValueChange={(v) => set("audience", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="everyone">Everyone</SelectItem>
                    <SelectItem value="logged_in">Logged-in users only</SelectItem>
                    <SelectItem value="guest">Guest users only</SelectItem>
                    <SelectItem value="new_customers">
                      New customers (no orders yet)
                    </SelectItem>
                    <SelectItem value="existing_customers">
                      Existing customers
                    </SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field
                label="Minimum Previous Orders"
                hint="0 = no requirement."
              >
                <Input
                  type="number"
                  min={0}
                  value={form.min_previous_orders}
                  onChange={(e) =>
                    set("min_previous_orders", Number(e.target.value))
                  }
                />
              </Field>
              <Field label="Minimum Total Purchase (৳)" hint="0 = no requirement.">
                <Input
                  type="number"
                  min={0}
                  value={form.min_total_purchase}
                  onChange={(e) =>
                    set("min_total_purchase", Number(e.target.value))
                  }
                />
              </Field>
            </div>
          </Section>

          <Separator />

          {/* ── Anti-abuse ────────────────────────────────────── */}
          <Section
            title="Spin Limits"
            description="Enforced on the server — clearing browser storage will not grant extra spins."
          >
            <div className="space-y-3">
              <ToggleRow
                label="Allow guests to spin"
                description="Turn off to require a logged-in account."
                checked={form.allow_guest_spin}
                onChange={(v) => set("allow_guest_spin", v)}
              />
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Spins per Mobile Number" hint="0 = unlimited.">
                  <Input
                    type="number"
                    min={0}
                    value={form.max_spins_per_phone}
                    onChange={(e) =>
                      set("max_spins_per_phone", Number(e.target.value))
                    }
                  />
                </Field>
                <Field label="Spins per Customer Account" hint="0 = unlimited.">
                  <Input
                    type="number"
                    min={0}
                    value={form.max_spins_per_customer}
                    onChange={(e) =>
                      set("max_spins_per_customer", Number(e.target.value))
                    }
                  />
                </Field>
                <Field label="Spins per Day" hint="Per mobile number. 0 = unlimited.">
                  <Input
                    type="number"
                    min={0}
                    value={form.max_spins_per_day}
                    onChange={(e) =>
                      set("max_spins_per_day", Number(e.target.value))
                    }
                  />
                </Field>
                <Field label="Cooldown (hours)" hint="0 = no cooldown.">
                  <Input
                    type="number"
                    min={0}
                    value={form.cooldown_hours}
                    onChange={(e) =>
                      set("cooldown_hours", Number(e.target.value))
                    }
                  />
                </Field>
              </div>
            </div>
          </Section>

          <Separator />

          {/* ── Checkout ──────────────────────────────────────── */}
          <Section title="Checkout Behaviour">
            <div className="space-y-3">
              <ToggleRow
                label="Auto-apply rewards at checkout"
                description="Customers never type a code; eligible rewards apply themselves."
                checked={form.auto_apply}
                onChange={(v) => set("auto_apply", v)}
              />
              <ToggleRow
                label="Allow stacking with other coupons"
                description="Off by default, matching how coupons behave elsewhere."
                checked={form.allow_coupon_stacking}
                onChange={(v) => set("allow_coupon_stacking", v)}
              />
              <Field
                label="Default Reward Validity (hours)"
                hint="720 = 30 days. Individual segments can override this."
              >
                <Input
                  type="number"
                  min={1}
                  value={form.reward_validity_hours}
                  onChange={(e) =>
                    set("reward_validity_hours", Number(e.target.value))
                  }
                />
              </Field>
            </div>
          </Section>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Campaign"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Small presentational helpers ──────────────────────────────

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}

function Field({
  label,
  required,
  hint,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${className || ""}`}>
      <Label className="text-xs">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
