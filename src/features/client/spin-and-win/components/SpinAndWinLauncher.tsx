"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Gift } from "lucide-react";
import { SpinAndWinModal } from "./SpinAndWinModal";
import { SpinRewardCornerBadge } from "./SpinRewardCornerBadge";
import { markCampaignSeen, shouldAutoOpen } from "../lib/spinDisplayStorage";
import { matchesPageTarget } from "@/features/admin/spin-and-win/lib/pageTargeting";
import type { PublicSpinCampaign } from "@/features/admin/spin-and-win/types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// SPIN & WIN LAUNCHER
// ═══════════════════════════════════════════════════════════════
// Mounted once in the storefront layout. Fetches the live campaign and
// applies the admin's display rules (page target, device target, delay,
// frequency). Renders nothing at all when the feature is off.

/** Matches Tailwind's `md` breakpoint. */
function useIsMobile() {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isMobile;
}

export function SpinAndWinLauncher() {
  const pathname = usePathname();
  const isMobile = useIsMobile();

  const [campaign, setCampaign] = useState<PublicSpinCampaign | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [hasClosed, setHasClosed] = useState(false);
  const [hasReward, setHasReward] = useState(false);
  const autoOpenedRef = useRef(false);

  // Load the campaign once per mount.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const response = await fetch("/api/spin-and-win/campaign");
        if (!response.ok) return;
        const json = await response.json();
        if (!cancelled) setCampaign(json?.data?.campaign ?? null);
      } catch {
        // Silent: a spinner outage must never disturb the storefront.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Device + page targeting, then the delayed auto-open.
  useEffect(() => {
    if (!campaign || !campaign.auto_open || autoOpenedRef.current) return;
    if (isMobile === null) return; // wait for the breakpoint to resolve

    if (isMobile && !campaign.show_on_mobile) return;
    if (!isMobile && !campaign.show_on_desktop) return;

    if (
      !matchesPageTarget({
        pathname,
        pageTarget: campaign.page_target,
        targetProductSlugs: campaign.target_product_slugs,
      })
    ) {
      return;
    }

    if (
      !shouldAutoOpen({
        campaignId: campaign.id,
        frequency: campaign.display_frequency,
        periodHours: campaign.display_period_hours,
      })
    ) {
      return;
    }

    const timer = setTimeout(
      () => {
        autoOpenedRef.current = true;
        markCampaignSeen(campaign.id);
        setIsOpen(true);
      },
      Math.max(0, campaign.open_delay_seconds) * 1000,
    );

    return () => clearTimeout(timer);
  }, [campaign, pathname, isMobile]);

  // Respect device targeting for the manual trigger too.
  const deviceAllowed =
    campaign === null || isMobile === null
      ? false
      : isMobile
        ? campaign.show_on_mobile
        : campaign.show_on_desktop;

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) setHasClosed(true);
  };

  return (
    <>
      {campaign && (
        <SpinAndWinModal
          campaign={campaign}
          open={isOpen}
          onOpenChange={handleOpenChange}
        />
      )}

      {/* Rendered even with no live campaign: a reward outlives the
          wheel that issued it, and the customer still needs the code. */}
      <SpinRewardCornerBadge onLoadedChange={setHasReward} />

      {/* Floating re-entry point, shown once dismissed when the admin
          allows reopening. Suppressed once a reward is in the corner —
          they have already won, and the server would refuse a second
          spin anyway. */}
      {campaign &&
        campaign.reopen_after_close &&
        hasClosed &&
        !isOpen &&
        deviceAllowed &&
        !hasReward && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="Open Spin and Win"
            className="fixed bottom-24 left-4 z-40 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-xl transition hover:scale-105 active:scale-95 lg:bottom-6"
          >
            <Gift className="h-4 w-4" />
            <span className="hidden sm:inline">Spin &amp; Win</span>
          </button>
        )}
    </>
  );
}
