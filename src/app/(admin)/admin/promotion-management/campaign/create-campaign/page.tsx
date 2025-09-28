import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateCampaignPage from "@/features/admin/campaigns/components/CampaignCreateFormNew";
import CampaignSkeleton from "@/features/admin/campaigns/components/CampaignSkeleton";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Campaign List",
      href: "/admin/promotion-management/campaign/campaign-list",
    },
    {
      label: "Create",
      href: "/admin/promotion-management/campaign/create-campaign",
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
        <CreateCampaignPage />;
      </AccessWrapperNew>
    </>
  );
};

export default page;
