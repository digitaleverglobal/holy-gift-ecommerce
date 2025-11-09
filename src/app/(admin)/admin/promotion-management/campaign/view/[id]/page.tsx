import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import CampaignViewPageNew from "@/features/admin/campaigns/components/CampaignViewPageNew";
import { getCampaignById } from "@/features/admin/campaigns/lib/api/getCampaignsServer";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";

interface PageProps {
  params: {
    id: string;
  };
}

export default async function Page({ params }: PageProps) {
  const { id } = params;
  const response = await getCampaignById(id);
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Campaign List",
      href: "/admin/promotion-management/campaign/campaign-list",
    },
    {
      label: "View",
      href: `/admin/promotion-management/campaign/view/${id}`,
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
        <CampaignViewPageNew campaign={response.data} />
      </StrictUserPermissionsWrapper>
    </>
  );
}
