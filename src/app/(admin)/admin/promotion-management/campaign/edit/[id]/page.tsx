import EditCampaignPage from "@/features/admin/campaigns/components/EditCampaignPage";
import { getCampaignById } from "@/features/admin/campaigns/lib/api/getCampaignsServer";
import React from "react";
interface PageProps {
  params: {
    id: string;
  };
}
const page = async ({ params }: PageProps) => {
  const { id } = params;
  const response = await getCampaignById(id);
  return <EditCampaignPage campaign={response.data} />;
};

export default page;
