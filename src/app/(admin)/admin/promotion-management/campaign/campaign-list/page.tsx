import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { CampaignsListPage } from "@/features/admin/campaigns/components/CampaignListPage";
import CampaignSkeleton from "@/features/admin/campaigns/components/CampaignSkeleton";
import getCampaigns, {
  getCampaignStats,
} from "@/features/admin/campaigns/lib/api/getCampaignsServer";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";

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
      label: "Campaign List",
      href: "/admin/promotion-management/campaign/campaign-list",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.CAMPAIGN.MANAGE}>
        <Breadcrumbs items={breadcrumbsItems} />
        <CampaignsListPage
          campaignsResponse={campaignsResponse.data}
          campaignStatsResponse={campaignStatsResponse}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
}
