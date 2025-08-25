import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ViewCollectionPage from "@/features/admin/collections/components/ViewCollectionPage";
import { getCollectionById } from "@/features/admin/collections/lib/apis/getCollectionsServer";

interface PageProps {
  params: {
    id: string;
  };
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  const response = await getCollectionById(id);

  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Collection",
      href: "/admin/promotion-management/collection/collection-list",
    },
    {
      label: "View Collection",
      href: `/admin/promotion-management/collection/view/${id}`,
    },
  ];

  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <ViewCollectionPage collection={response.data} />
    </>
  );
}
