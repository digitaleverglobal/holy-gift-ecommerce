"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Gift, PackageCheck, Truck } from "lucide-react";
import type { IOrderSpinReward } from "../types/api-types";

// ═══════════════════════════════════════════════════════════════
// SPIN & WIN REWARD SECTION — Order Details
// ═══════════════════════════════════════════════════════════════
// Makes it unmistakable that a discount (or a ৳0 line item) came from a
// Spin & Win reward rather than someone editing the price by hand.

const REWARD_TYPE_LABELS: Record<string, string> = {
  percentage: "Percentage Discount",
  fixed: "Fixed Amount Discount",
  free_product: "Free Product",
  free_shipping: "Free Shipping",
};

interface SpinRewardSectionProps {
  spinReward: IOrderSpinReward;
  shippingCharge: number;
  grandTotal: number;
}

export function SpinRewardSection({
  spinReward,
  shippingCharge,
  grandTotal,
}: SpinRewardSectionProps) {
  const isFreeProduct = spinReward.reward_type === "free_product";
  const originalSubtotal = spinReward.original_subtotal || 0;
  const discount = spinReward.discount_amount || 0;
  const finalProductTotal = Math.max(0, originalSubtotal - discount);

  return (
    <Card className="border-primary/40 bg-primary/[0.03]">
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-lg font-semibold text-gray-900">
          <span className="flex items-center gap-2">
            {isFreeProduct ? (
              <PackageCheck className="h-5 w-5 text-primary" />
            ) : (
              <Gift className="h-5 w-5 text-primary" />
            )}
            🎁 Spin &amp; Win{isFreeProduct ? " Free Product" : " Reward"}
          </span>
          <Badge className="border-primary/30 bg-primary/10 text-primary">
            {REWARD_TYPE_LABELS[spinReward.reward_type] ||
              spinReward.reward_type}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Detail label="Campaign" value={spinReward.campaign_name || "—"} />
          <Detail label="Reward" value={spinReward.reward_label || "—"} />

          <div className="space-y-0.5">
            <p className="text-xs text-gray-500">Reward ID</p>
            <Link
              href={`/admin/promotion-management/spin-and-win?tab=winners&search=${encodeURIComponent(
                spinReward.reward_code,
              )}`}
              className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-primary hover:underline"
            >
              {spinReward.reward_code}
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          {isFreeProduct && spinReward.free_product_title && (
            <Detail
              label="Free Product"
              value={`${spinReward.free_product_title}${
                spinReward.free_product_quantity
                  ? ` × ${spinReward.free_product_quantity}`
                  : ""
              }`}
            />
          )}
        </div>

        {/* Money breakdown — shows exactly where the discount came from */}
        <div className="space-y-1.5 rounded-lg border bg-white p-3">
          <Row
            label={isFreeProduct ? "Original Product Total" : "Original Order Total"}
            value={`৳${originalSubtotal.toLocaleString()}`}
          />
          <Row
            label="Reward Discount"
            value={`-৳${discount.toLocaleString()}`}
            tone="discount"
          />
          <Row
            label={isFreeProduct ? "Final Product Price" : "Final Product Total"}
            value={`৳${finalProductTotal.toLocaleString()}`}
            emphasis
          />

          <div className="border-t pt-1.5">
            <Row
              label="Delivery"
              value={
                spinReward.free_delivery
                  ? "FREE (reward)"
                  : `৳${shippingCharge.toLocaleString()}`
              }
            />
            <Row
              label="Order Total"
              value={`৳${grandTotal.toLocaleString()}`}
              emphasis
            />
          </div>
        </div>

        {isFreeProduct && !spinReward.free_delivery && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            The product was won for free — the delivery charge is still payable
            by the customer.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-sm font-semibold text-gray-900">{value}</p>
    </div>
  );
}

function Row({
  label,
  value,
  tone,
  emphasis,
}: {
  label: string;
  value: string;
  tone?: "discount";
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className={emphasis ? "font-medium text-gray-900" : "text-gray-600"}>
        {label}
      </span>
      <span
        className={
          tone === "discount"
            ? "font-semibold text-green-600"
            : emphasis
              ? "font-bold text-gray-900"
              : "font-medium text-gray-900"
        }
      >
        {value}
      </span>
    </div>
  );
}
