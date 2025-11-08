import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import CreateCollectionPageSkeleton from "@/features/admin/collections/components/CreateCollectionPageSkeleton";
import ViewCollectionPage from "@/features/admin/collections/components/ViewCollectionPage";
import { getCollectionById } from "@/features/admin/collections/lib/apis/getCollectionsServer";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";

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
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.COLLECTION.MANAGE}>
        <Breadcrumbs items={breadcrumbsItems} />
        <ViewCollectionPage collection={response.data} />
      </StrictUserPermissionsWrapper>
    </>
  );
}
