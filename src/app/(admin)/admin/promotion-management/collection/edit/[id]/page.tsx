import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import EditCollectionPage from "@/features/admin/collections/components/EditCollectionPage";
import { getCollectionById } from "@/features/admin/collections/lib/apis/getCollectionsServer";
import React from "react";

interface PageProps {
  params: {
    id: string;
  };
}

const page = async ({ params }: PageProps) => {
  const { id } = await params;
  const response = await getCollectionById(id);
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Collection",
      href: "/admin/promotion-management/collection/collection-list",
    },
    {
      label: "Edit Collection",
      href: `/admin/promotion-management/collection/edit/${id}`,
    },
  ];
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <EditCollectionPage collection={response.data} />
    </>
  );
};

export default page;
