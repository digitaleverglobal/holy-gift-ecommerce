import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateCollectionPage from "@/features/admin/collections/components/CreateCollectionForm";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Collection",
      href: "/admin/promotion-management/collection/collection-list",
    },
    {
      label: "Create Collection",
      href: "/admin/promotion-management/collection/create-collection",
    },
  ];
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <CreateCollectionPage />
    </>
  );
};

export default page;
