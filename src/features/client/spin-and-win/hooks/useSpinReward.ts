"use client";

import { useEffect, useState } from "react";
import type { SpinRewardDisplay } from "@/features/client/product/types/product";

// ═══════════════════════════════════════════════════════════════
// useSpinReward — checkout-side reward lookup
// ═══════════════════════════════════════════════════════════════
// Shared by every order path (cart checkout, product details, landing
// page) so a customer's reward behaves identically wherever they buy.
//
// Sends only variant ids and quantities. Every monetary value in the
// response is computed by the server from database prices, and order
// creation re-runs the same evaluation — so nothing here can be
// tampered with to change what is actually charged.

export interface SpinRewardCartLine {
  product_variant_id: string;
  quantity: number;
}

/**
 * Looks up the reward attached to `phone` and prices it against `items`.
 *
 * Returns null until the phone number is a plausible BD mobile and the
 * cart has at least one line. Re-runs whenever either changes so the
 * "add ৳X more" nudge stays accurate as the cart is edited.
 */
export function useSpinReward(
  phone: string | undefined,
  items: SpinRewardCartLine[],
): SpinRewardDisplay | null {
  const [reward, setReward] = useState<SpinRewardDisplay | null>(null);

  // Serialised so the effect compares cart *contents*, not array identity.
  const itemsKey = items
    .map((item) => `${item.product_variant_id}:${item.quantity}`)
    .join("|");

  useEffect(() => {
    const trimmed = phone?.trim() || "";
    const digits = trimmed.replace(/\D/g, "");
    const local = digits.startsWith("88") ? digits.slice(2) : digits;

    // Wait for a complete number before asking the server.
    if (!/^01[3-9]\d{8}$/.test(local) || items.length === 0) {
      setReward(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/spin-and-win/reward", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: trimmed, items }),
          signal: controller.signal,
        });
        const json = await response.json();
        setReward(json?.data?.reward ?? null);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          // A reward lookup failure must never block checkout.
          setReward(null);
        }
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // `itemsKey` stands in for `items`; including the array itself would
    // re-fire on every parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, itemsKey]);

  return reward;
}

/** The discount to subtract from the displayed subtotal (0 for free shipping). */
export function spinDiscountOf(reward: SpinRewardDisplay | null): number {
  return reward?.is_applicable && !reward.free_delivery
    ? reward.discount_amount
    : 0;
}

/** Whether the reward waives the delivery charge. */
export function spinFreeDeliveryOf(reward: SpinRewardDisplay | null): boolean {
  return Boolean(reward?.is_applicable && reward.free_delivery);
}

/** The code to send with the order, or undefined when nothing applies. */
export function spinRewardCodeOf(
  reward: SpinRewardDisplay | null,
): string | undefined {
  return reward?.is_applicable ? reward.reward_code : undefined;
}
