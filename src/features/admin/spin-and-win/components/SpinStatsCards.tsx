"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BadgeCheck,
  Gift,
  PackageCheck,
  Percent,
  ShoppingCart,
  Ticket,
  TrendingUp,
  XCircle,
} from "lucide-react";
import type { SpinStats } from "../lib/api/spinAndWinApi";

// ═══════════════════════════════════════════════════════════════
// SPIN & WIN — SUMMARY CARDS
// ═══════════════════════════════════════════════════════════════

interface StatCard {
  label: string;
  value: string;
  hint?: string;
  icon: React.ElementType;
  tone: "default" | "success" | "warning" | "danger";
}

const TONE_STYLES: Record<StatCard["tone"], string> = {
  default: "bg-blue-50 text-blue-700",
  success: "bg-green-50 text-green-700",
  warning: "bg-amber-50 text-amber-700",
  danger: "bg-red-50 text-red-700",
};

function formatCurrency(value: number): string {
  return `৳${Math.round(value).toLocaleString()}`;
}

export function SpinStatsCards({
  stats,
  isLoading,
}: {
  stats: SpinStats | null;
  isLoading: boolean;
}) {
  if (isLoading || !stats) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-[88px] w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const cards: StatCard[] = [
    {
      label: "Total Spins",
      value: stats.total_spins.toLocaleString(),
      hint: `${stats.win_rate}% win rate`,
      icon: TrendingUp,
      tone: "default",
    },
    {
      label: "Total Winners",
      value: stats.total_winners.toLocaleString(),
      icon: Gift,
      tone: "success",
    },
    {
      label: "Rewards Issued",
      value: stats.rewards_issued.toLocaleString(),
      hint: `${stats.rewards_available} still available`,
      icon: Ticket,
      tone: "default",
    },
    {
      label: "Rewards Used",
      value: stats.rewards_used.toLocaleString(),
      hint: `${stats.reward_usage_rate}% usage rate`,
      icon: BadgeCheck,
      tone: "success",
    },
    {
      label: "Spin & Win Orders",
      value: stats.spin_orders.toLocaleString(),
      hint: `${stats.conversion_rate}% conversion`,
      icon: ShoppingCart,
      tone: "default",
    },
    {
      label: "Discount Given",
      value: formatCurrency(stats.total_discount_given),
      hint: `on ${formatCurrency(stats.total_spin_revenue)} revenue`,
      icon: Percent,
      tone: "warning",
    },
    {
      label: "Free Products Claimed",
      value: stats.free_products_claimed.toLocaleString(),
      icon: PackageCheck,
      tone: "success",
    },
    {
      label: "Expired / Cancelled",
      value: (stats.rewards_expired + stats.rewards_cancelled).toLocaleString(),
      hint: `${stats.rewards_expired} expired`,
      icon: XCircle,
      tone: "danger",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="overflow-hidden">
            <CardContent className="flex items-start gap-3 p-4">
              <div className={`rounded-lg p-2 ${TONE_STYLES[card.tone]}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs text-muted-foreground">
                  {card.label}
                </p>
                <p className="text-xl font-bold tracking-tight">{card.value}</p>
                {card.hint && (
                  <p className="truncate text-[11px] text-muted-foreground">
                    {card.hint}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
