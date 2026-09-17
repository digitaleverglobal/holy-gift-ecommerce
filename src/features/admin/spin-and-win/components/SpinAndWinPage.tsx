"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, Gift, Trophy } from "lucide-react";
import { SpinStatsCards } from "./SpinStatsCards";
import { CampaignsTab } from "./CampaignsTab";
import { IssuedRewardsTab } from "./IssuedRewardsTab";
import {
  getCampaigns,
  getSpinStats,
  type CampaignListItem,
  type SpinStats,
} from "../lib/api/spinAndWinApi";

// ═══════════════════════════════════════════════════════════════
// SPIN & WIN — ADMIN ROOT
// ═══════════════════════════════════════════════════════════════
// Mirrors the Complaint Management page layout: a header, a card, and
// tabbed sections.

export function SpinAndWinPage() {
  const [campaigns, setCampaigns] = useState<CampaignListItem[]>([]);
  const [stats, setStats] = useState<SpinStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setStatsLoading(true);
    try {
      const [campaignList, statsData] = await Promise.all([
        getCampaigns().catch(() => [] as CampaignListItem[]),
        getSpinStats().catch(() => null),
      ]);
      setCampaigns(campaignList);
      setStats(statsData);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const activeCampaign = campaigns.find((c) => c.status === "active");

  return (
    <div className="mx-auto w-full min-w-0 space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          Spin &amp; Win
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          {activeCampaign ? (
            <>
              <span className="font-medium text-green-700">
                {activeCampaign.name}
              </span>{" "}
              is live on the storefront.
            </>
          ) : (
            "No campaign is currently live — the spinner is hidden from customers."
          )}
        </p>
      </div>

      <SpinStatsCards stats={stats} isLoading={statsLoading} />

      <Card className="min-w-0 overflow-hidden">
        <CardContent className="p-3 sm:p-5 lg:p-6">
          <Tabs defaultValue="campaigns" className="w-full">
            <TabsList className="grid h-auto min-h-10 w-full grid-flow-col auto-cols-fr gap-1 p-1">
              <TabsTrigger
                value="campaigns"
                className="flex cursor-pointer flex-col items-center gap-1 py-2 text-xs sm:flex-row sm:gap-2 sm:py-1 sm:text-sm"
              >
                <Gift className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
                <span>Campaigns</span>
              </TabsTrigger>
              <TabsTrigger
                value="winners"
                className="flex cursor-pointer flex-col items-center gap-1 py-2 text-xs sm:flex-row sm:gap-2 sm:py-1 sm:text-sm"
              >
                <Trophy className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
                <span>Winners &amp; Rewards</span>
              </TabsTrigger>
              <TabsTrigger
                value="reporting"
                className="flex cursor-pointer flex-col items-center gap-1 py-2 text-xs sm:flex-row sm:gap-2 sm:py-1 sm:text-sm"
              >
                <BarChart3 className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
                <span>Reporting</span>
              </TabsTrigger>
            </TabsList>

            <div className="mt-4 min-w-0 sm:mt-6">
              <TabsContent value="campaigns">
                <CampaignsTab onChanged={loadOverview} />
              </TabsContent>

              <TabsContent value="winners">
                <IssuedRewardsTab campaigns={campaigns} />
              </TabsContent>

              <TabsContent value="reporting">
                <ReportingTab campaigns={campaigns} />
              </TabsContent>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Per-campaign breakdown ────────────────────────────────────

function ReportingTab({ campaigns }: { campaigns: CampaignListItem[] }) {
  const [campaignId, setCampaignId] = useState<string>("");
  const [stats, setStats] = useState<SpinStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);

    getSpinStats(campaignId || undefined)
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [campaignId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCampaignId("")}
          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
            campaignId === ""
              ? "border-primary bg-primary text-primary-foreground"
              : "hover:bg-muted"
          }`}
        >
          All campaigns
        </button>
        {campaigns.map((campaign) => (
          <button
            key={campaign.id}
            type="button"
            onClick={() => setCampaignId(campaign.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              campaignId === campaign.id
                ? "border-primary bg-primary text-primary-foreground"
                : "hover:bg-muted"
            }`}
          >
            {campaign.name}
          </button>
        ))}
      </div>

      <SpinStatsCards stats={stats} isLoading={isLoading} />
    </div>
  );
}
