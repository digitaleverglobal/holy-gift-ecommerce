import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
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
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <ViewCampaignPage campaign={response.data} />
    </>
  );
}
