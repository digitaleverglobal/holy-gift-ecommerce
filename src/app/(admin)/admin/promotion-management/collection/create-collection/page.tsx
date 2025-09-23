import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateCollectionPage from "@/features/admin/collections/components/CreateCollectionForm";
import CreateCollectionPageSkeleton from "@/features/admin/collections/components/CreateCollectionPageSkeleton";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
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
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapperNew
        permissionCode={PERMISSIONS.COLLECTION.MANAGE}
        loader={<CreateCollectionPageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <CreateCollectionPage />
      </AccessWrapperNew>
    </>
  );
};

export default page;
