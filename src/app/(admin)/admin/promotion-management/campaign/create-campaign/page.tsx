import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateCampaignPage from "@/features/admin/campaigns/components/CampaignCreateForm";
import React from "react";

const page = () => {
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
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <CreateCampaignPage />;
    </>
  );
};

export default page;
