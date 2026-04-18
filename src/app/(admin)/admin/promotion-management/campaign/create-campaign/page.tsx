import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import CreateCampaignPage from "@/features/admin/campaigns/components/CampaignCreateFormNew";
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
      <StrictUserPermissionsWrapper permission={PERMISSIONS.CAMPAIGN.MANAGE}>
        <Breadcrumbs items={breadcrumbsItems} />
        <CreateCampaignPage />;
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
