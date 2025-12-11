import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import EditCampaignPageNew from "@/features/admin/campaigns/components/EditCampaignPageNew";
import { getCampaignById } from "@/features/admin/campaigns/lib/api/getCampaignsServer";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";
interface PageProps {
  params: Promise<{
    id: string;
  }>;
}
const page = async ({ params }: PageProps) => {
  const { id } = await params;
  const response = await getCampaignById(id);
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Campaign List",
      href: "/admin/promotion-management/campaign/campaign-list",
    },
    {
      label: "Edit",
      href: `/admin/promotion-management/campaign/edit/${id}`,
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
        <EditCampaignPageNew campaign={response.data} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
