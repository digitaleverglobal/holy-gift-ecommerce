import ViewCampaignPage from "@/features/admin/campaigns/components/ViewCampaignPage";
import { getCampaignById } from "@/features/admin/campaigns/lib/api/getCampaignsServer";

interface PageProps {
  params: {
    id: string;
  };
}

export default async function Page({ params }: PageProps) {
  const { id } = params;
  const response = await getCampaignById(id);

  return <ViewCampaignPage campaign={response.data} />;
}
