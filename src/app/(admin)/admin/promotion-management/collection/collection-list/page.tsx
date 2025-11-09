import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { CollectionsListPage } from "@/features/admin/collections/components/CollectionListPage";
import getCollections, {
  getCollectionStats,
} from "@/features/admin/collections/lib/apis/getCollectionsServer";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const collectionsResponse = await getCollections({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "createdAt",
    order: (params.order as "asc" | "desc") || "asc",
    status: params.status as string,
    search: params.search as string,
  });
  console.log(collectionsResponse);
  const collectionStatsResponse = getCollectionStats();
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Collection",
      href: "/admin/promotion-management/collection/collection-list",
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
        <CollectionsListPage
          collectionsResponse={collectionsResponse.data}
          collectionStatsResponse={collectionStatsResponse}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
}
