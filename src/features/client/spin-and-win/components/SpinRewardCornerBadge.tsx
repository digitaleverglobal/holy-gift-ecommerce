"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Copy, Gift, PackageCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import {
  WON_REWARD_EVENT,
  clearWonReward,
  readWonReward,
} from "../lib/spinDisplayStorage";
import type {
  RewardEvaluation,
  SpinRewardType,
} from "@/features/admin/spin-and-win/types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// WON REWARD — CORNER BADGE
// ═══════════════════════════════════════════════════════════════
// Keeps a won reward in front of the customer after the modal closes.
// This matters most when the wheel is set to open once per visit: the
// modal never comes back on its own, so without this the code is gone
// the moment it is dismissed.
//
// Only the reward *code* is stored locally. Everything shown here is
// re-fetched from the server, so a reward that has since been used,
// cancelled or expired simply stops rendering — the badge can never
// promise something the customer no longer has.

const ICONS: Partial<Record<SpinRewardType, typeof Gift>> = {
  free_shipping: Truck,
  free_product: PackageCheck,
};

function formatExpiry(expiresAt?: string): string | null {
  if (!expiresAt) return null;

  const expiry = new Date(expiresAt);
  if (Number.isNaN(expiry.getTime())) return null;

  const msLeft = expiry.getTime() - Date.now();
  if (msLeft <= 0) return "Expired";

  const hoursLeft = Math.floor(msLeft / (1000 * 60 * 60));
  if (hoursLeft < 1) return "Expires in under an hour";
  if (hoursLeft < 24) return `Expires in ${hoursLeft}h`;

  const daysLeft = Math.floor(hoursLeft / 24);
  return `Expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`;
}

export function SpinRewardCornerBadge({
  onLoadedChange,
}: {
  /** Lets the launcher hide its own button while a reward is showing. */
  onLoadedChange?: (hasReward: boolean) => void;
}) {
  const [reward, setReward] = useState<RewardEvaluation | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const refresh = useCallback(async () => {
    const stored = readWonReward();
    if (!stored) {
      setReward(null);
      return;
    }

    try {
      const response = await fetch("/api/spin-and-win/reward", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // No cart lines — this is a "does it still exist" check, not a
        // price quote, so applicability is deliberately ignored below.
        body: JSON.stringify({
          phone: stored.phone,
          reward_code: stored.code,
          items: [],
        }),
      });
      const json = await response.json();
      const found: RewardEvaluation | null = json?.data?.reward ?? null;

      if (!found) {
        // Used, expired or cancelled — stop asking about it.
        clearWonReward();
        setReward(null);
        return;
      }
      setReward(found);
    } catch {
      // Offline or a blip: leave whatever is already on screen.
    }
  }, []);

  useEffect(() => {
    void refresh();

    const onChanged = () => void refresh();
    const onVisible = () => {
      // Catches an order placed in another tab.
      if (document.visibilityState === "visible") void refresh();
    };

    window.addEventListener(WON_REWARD_EVENT, onChanged);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(WON_REWARD_EVENT, onChanged);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  useEffect(() => {
    onLoadedChange?.(Boolean(reward));
  }, [reward, onLoadedChange]);

  if (!reward) return null;

  const expiry = formatExpiry(reward.expires_at);
  if (expiry === "Expired") return null;

  const Icon = ICONS[reward.reward_type] || Gift;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(reward.reward_code);
      toast.success("Reward code copied");
    } catch {
      toast.error("Could not copy the code");
    }
  };

  return (
    <div className="fixed bottom-24 left-4 z-40 lg:bottom-6">
      {isExpanded ? (
        <div className="w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-emerald-100 bg-white p-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <Icon className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-emerald-900">
                {reward.label}
              </p>
              {reward.campaign_name && (
                <p className="truncate text-[11px] text-gray-500">
                  {reward.campaign_name}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              aria-label="Collapse reward"
              className="rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={copyCode}
            className="mt-3 flex w-full items-center justify-between gap-2 rounded-lg border border-dashed border-emerald-300 bg-emerald-50/60 px-3 py-2 text-left transition hover:bg-emerald-50"
          >
            <span className="font-mono text-sm font-bold tracking-wider text-emerald-800">
              {reward.reward_code}
            </span>
            <Copy className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
          </button>

          <div className="mt-2 space-y-0.5 text-[11px] text-gray-600">
            {reward.min_order_value > 0 && (
              <p>Minimum order ৳{reward.min_order_value.toLocaleString()}</p>
            )}
            {expiry && <p>{expiry}</p>}
            <p className="text-gray-500">
              Applied automatically at checkout with your phone number.
            </p>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          aria-label={`Your reward: ${reward.label}`}
          className="flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xl transition hover:scale-105 active:scale-95"
        >
          <Icon className="h-4 w-4" />
          <span className="max-w-[9rem] truncate">{reward.label}</span>
        </button>
      )}
    </div>
  );
}
