import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { CampaignsListPage } from "@/features/admin/campaigns/components/CampaignListPage";
import getCampaigns, {
  getCampaignStats,
} from "@/features/admin/campaigns/lib/api/getCampaignsServer";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const campaignsResponse = await getCampaigns({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
    status: params.status as string,
    search: params.search as string,
  });

  const campaignStatsResponse = getCampaignStats();
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Promotion Management",
      href: "/admin/promotion-management/campaign/campaign-list",
    },
  ];
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <CampaignsListPage
        campaignsResponse={campaignsResponse.data}
        campaignStatsResponse={campaignStatsResponse}
      />
    </>
  );
}
