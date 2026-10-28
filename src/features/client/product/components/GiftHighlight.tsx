"use client";

import type { ReactNode } from "react";
import { Gift } from "lucide-react";
import { getFullUrl } from "@/lib/uploadToCloud";

interface GiftHighlightProps {
  image?: string;
  title: string;
  /** Banner line above the title, e.g. "Buy 2, get 1 gift free!" */
  headline?: string;
  /** Small pill on top, e.g. "FREE GIFT" / "Campaign Gift" */
  badge?: string;
  /** Rendered when the gift itself isn't free */
  priceText?: string;
  /** Extra rows below the title (variant picker, qty/price summary) */
  children?: ReactNode;
}

/**
 * 🎁 Prominent highlight card for gift products. Shared by the product
 * page, campaign page and the order form so the gift reads as a banner
 * wherever it shows, instead of a plain text row.
 */
export function GiftHighlight({
  image,
  title,
  headline,
  badge = "FREE GIFT",
  priceText,
  children,
}: GiftHighlightProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-amber-400 bg-gradient-to-r from-amber-50 via-amber-50/80 to-orange-50 p-3 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-white border border-amber-200 flex-shrink-0">
          {image ? (
            <img
              src={getFullUrl(image)}
              alt={title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-amber-500">
              <Gift className="w-6 h-6" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          {badge && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Gift className="w-3 h-3" />
              {badge}
            </span>
          )}
          {headline && (
            <p className="mt-1 text-base font-semibold text-amber-900">
              {headline}
            </p>
          )}
          <p className="text-sm font-medium text-amber-800 truncate">
            {title}
            {priceText && (
              <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
                {priceText}
              </span>
            )}
          </p>
        </div>
      </div>

      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}
