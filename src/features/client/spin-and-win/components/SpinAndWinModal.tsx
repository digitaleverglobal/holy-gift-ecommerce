"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Gift,
  Loader2,
  PartyPopper,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { SpinWheel, computeTargetRotation } from "./SpinWheel";
import {
  notifyWonRewardChanged,
  saveSpinIdentity,
  saveWonReward,
} from "../lib/spinDisplayStorage";
import type {
  PublicSpinCampaign,
  SpinResult,
} from "@/features/admin/spin-and-win/types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// SPIN & WIN MODAL
// ═══════════════════════════════════════════════════════════════
// Three states: the entry form, the spinning wheel, and the result.
// All copy comes from the campaign document so the admin controls every
// word without a deploy.

const SPIN_DURATION_SECONDS = 5;

interface SpinAndWinModalProps {
  campaign: PublicSpinCampaign;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SpinAndWinModal({
  campaign,
  open,
  onOpenChange,
}: SpinAndWinModalProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Guards against a double-submit landing two spins.
  const inFlightRef = useRef(false);
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    };
  }, []);

  // Reset when the modal is dismissed so a reopen starts clean.
  useEffect(() => {
    if (!open) {
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
      inFlightRef.current = false;
      setIsSpinning(false);
      setShowResult(false);
      setFormError(null);
    }
  }, [open]);

  const validate = (): string | null => {
    if (name.trim().length < 2) return "Please enter your full name.";
    const digits = phone.replace(/\D/g, "");
    const local = digits.startsWith("88") ? digits.slice(2) : digits;
    if (!/^01[3-9]\d{8}$/.test(local)) {
      return "Please enter a valid Bangladeshi mobile number.";
    }
    return null;
  };

  const handleSpin = async () => {
    if (inFlightRef.current || isSpinning) return;

    const error = validate();
    if (error) {
      setFormError(error);
      return;
    }
    setFormError(null);
    inFlightRef.current = true;
    setIsSpinning(true);

    try {
      const response = await fetch("/api/spin-and-win/spin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() }),
      });
      const json = await response.json();

      const spinResult: SpinResult | undefined = json?.data?.result;
      if (!json?.success || !json?.data?.spun || !spinResult) {
        const message =
          json?.data?.message ||
          json?.error?.message ||
          json?.message ||
          "Unable to spin right now. Please try again.";
        setFormError(message);
        setIsSpinning(false);
        inFlightRef.current = false;
        return;
      }

      // Remember the number so checkout can find the reward automatically.
      saveSpinIdentity(name.trim(), phone.trim());
      if (spinResult.is_winning && spinResult.reward_code) {
        saveWonReward(spinResult.reward_code, phone.trim());
      }

      // Animate to the segment the *backend* chose.
      setResult(spinResult);
      setRotation((current) =>
        computeTargetRotation(
          spinResult.segment_index,
          campaign.segments.length,
          current,
        ),
      );

      // Reveal the outcome only once the wheel has settled.
      revealTimerRef.current = setTimeout(() => {
        setIsSpinning(false);
        setShowResult(true);
        inFlightRef.current = false;
        // Raise the corner badge at the same moment, not mid-spin.
        notifyWonRewardChanged();
      }, SPIN_DURATION_SECONDS * 1000);
    } catch {
      setFormError("Something went wrong. Please try again.");
      setIsSpinning(false);
      inFlightRef.current = false;
    }
  };

  const handleCopyCode = async () => {
    if (!result?.reward_code) return;
    try {
      await navigator.clipboard.writeText(result.reward_code);
      toast.success("Reward code copied");
    } catch {
      toast.error("Could not copy the code");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto border-0 p-0 sm:max-w-lg lg:max-w-2xl"
      >
        {/* Accessible title; the visible heading is styled below. */}
        <DialogTitle className="sr-only">{campaign.display_title}</DialogTitle>

        <div className="relative overflow-hidden rounded-xl bg-gradient-to-b from-[#EAF7EF] via-[#F5FBF7] to-white">
          {/* Decorative sparkles + glow, mirroring the campaign artwork */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-emerald-300/30 blur-3xl"
          />
          <Sparkle className="absolute top-6 left-6 h-5 w-5 text-amber-400/80" />
          <Sparkle className="absolute top-8 right-12 h-4 w-4 text-amber-400/70" />
          <Sparkle className="absolute top-[42%] right-6 h-4 w-4 text-amber-400/60" />
          <Sparkle className="absolute top-[38%] left-4 h-3.5 w-3.5 text-amber-400/50" />

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close"
            className="absolute top-3 right-3 z-30 rounded-full border border-emerald-100 bg-white/90 p-1.5 text-emerald-700 shadow-sm transition hover:bg-white hover:text-emerald-900"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative px-5 pt-6 pb-6 sm:px-7">
            {showResult && result ? (
              <SpinResultView
                result={result}
                onClose={() => onOpenChange(false)}
                onCopyCode={handleCopyCode}
              />
            ) : (
              <>
                <SpinWheel
                  segments={campaign.segments}
                  rotation={rotation}
                  isSpinning={isSpinning}
                  spinDurationSeconds={SPIN_DURATION_SECONDS}
                />

                {/* Heading — badge, title, subtitle all come from the campaign */}
                <div className="mt-5 text-center">
                  {campaign.display_badge && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900 shadow-sm">
                      {campaign.display_badge}
                    </span>
                  )}
                  <h2 className="mt-3 text-lg font-extrabold tracking-tight text-emerald-800 sm:text-xl">
                    {campaign.display_title}
                  </h2>
                  {campaign.display_subtitle && (
                    <p className="mx-auto mt-1 max-w-sm text-sm text-gray-600">
                      {campaign.display_subtitle}
                    </p>
                  )}
                </div>

                {/* Entry form */}
                <div className="mt-5 space-y-3">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="spin-name"
                      className="text-xs font-semibold text-emerald-900"
                    >
                      Your Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="spin-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      disabled={isSpinning}
                      autoComplete="name"
                      className="h-11 rounded-xl border-emerald-200 bg-white focus-visible:border-emerald-400 focus-visible:ring-emerald-200"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="spin-phone"
                      className="text-xs font-semibold text-emerald-900"
                    >
                      Mobile Number <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="spin-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      inputMode="numeric"
                      disabled={isSpinning}
                      autoComplete="tel"
                      className="h-11 rounded-xl border-emerald-200 bg-white focus-visible:border-emerald-400 focus-visible:ring-emerald-200"
                    />
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="rounded-lg bg-red-50 px-3 py-2 text-center text-xs font-medium text-red-700"
                    >
                      {formError}
                    </p>
                  )}

                  <Button
                    onClick={handleSpin}
                    disabled={isSpinning}
                    size="lg"
                    className="h-12 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-base font-bold text-white shadow-lg transition hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-80"
                  >
                    {isSpinning ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Spinning...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-5 w-5" />
                        Spin the Wheel
                      </>
                    )}
                  </Button>

                  {campaign.terms && (
                    <p className="text-center text-[11px] leading-relaxed text-gray-500">
                      {campaign.terms}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════
// RESULT VIEW
// ═══════════════════════════════════════════════════════════════

function SpinResultView({
  result,
  onClose,
  onCopyCode,
}: {
  result: SpinResult;
  onClose: () => void;
  onCopyCode: () => void;
}) {
  if (!result.is_winning) {
    return (
      <div className="py-6 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <Gift className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-bold">{result.reward_label}</h3>
        <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">
          {result.description}
        </p>
        <Button onClick={onClose} className="mt-6 w-full" size="lg">
          Continue Shopping
        </Button>
      </div>
    );
  }

  return (
    <div className="py-4 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 animate-bounce items-center justify-center rounded-full bg-primary/15">
        <PartyPopper className="h-8 w-8 text-primary" />
      </div>

      <h3 className="text-lg font-semibold text-muted-foreground">
        🎉 Congratulations!
      </h3>
      <p className="mt-1 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-3xl font-extrabold text-transparent sm:text-4xl">
        {result.reward_label}
      </p>

      <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">
        {result.description}
      </p>

      {/* Reward details */}
      <div className="mt-5 space-y-2 rounded-xl border bg-muted/40 p-4 text-left">
        {result.reward_code && (
          <button
            type="button"
            onClick={onCopyCode}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-dashed border-primary/40 bg-background px-3 py-2 transition hover:bg-primary/5"
          >
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <Ticket className="h-3.5 w-3.5" />
              Reward code
            </span>
            <span className="font-mono text-sm font-bold tracking-wider text-primary">
              {result.reward_code}
            </span>
          </button>
        )}

        {result.product_title && (
          <DetailRow label="Free product" value={result.product_title} />
        )}
        {Boolean(result.min_order_value && result.min_order_value > 0) && (
          <DetailRow
            label="Minimum order"
            value={`৳${result.min_order_value!.toLocaleString()}`}
          />
        )}
        {result.expires_at && (
          <DetailRow
            label="Valid until"
            value={new Date(result.expires_at).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          />
        )}
      </div>

      <p className="mt-3 text-[11px] text-muted-foreground">
        Your reward is saved to <strong>your mobile number</strong> and applies
        automatically at checkout.
      </p>

      <Button onClick={onClose} className="mt-4 w-full" size="lg">
        Start Shopping
      </Button>
    </div>
  );
}

/** Decorative four-point sparkle, matching the campaign artwork. */
function Sparkle({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={`pointer-events-none ${className || ""}`}
      fill="currentColor"
    >
      <path d="M12 0 L14.2 9.8 L24 12 L14.2 14.2 L12 24 L9.8 14.2 L0 12 L9.8 9.8 Z" />
    </svg>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-semibold text-foreground">{value}</span>
    </div>
  );
}
