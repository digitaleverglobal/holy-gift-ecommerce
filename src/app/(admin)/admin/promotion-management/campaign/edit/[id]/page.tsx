import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CampaignSkeleton from "@/features/admin/campaigns/components/CampaignSkeleton";
import EditCampaignPageNew from "@/features/admin/campaigns/components/EditCampaignPageNew";
import { getCampaignById } from "@/features/admin/campaigns/lib/api/getCampaignsServer";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";
interface PageProps {
  params: {
    id: string;
  };
}
const page = async ({ params }: PageProps) => {
  const { id } = params;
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
      <AccessWrapperNew
        permissionCode={PERMISSIONS.CAMPAIGN.MANAGE}
        loader={<CampaignSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <EditCampaignPageNew campaign={response.data} />
      </AccessWrapperNew>
    </>
  );
};

export default page;
