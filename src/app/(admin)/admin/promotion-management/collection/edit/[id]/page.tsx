import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import CreateCollectionPageSkeleton from "@/features/admin/collections/components/CreateCollectionPageSkeleton";
import EditCollectionPage from "@/features/admin/collections/components/EditCollectionPage";
import { getCollectionById } from "@/features/admin/collections/lib/apis/getCollectionsServer";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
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
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.COLLECTION.MANAGE}>
        <Breadcrumbs items={breadcrumbsItems} />
        <EditCollectionPage collection={response.data} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
