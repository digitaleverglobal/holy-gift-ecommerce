import { CollectionsListPage } from "@/features/admin/collections/components/CollectionListPage";
import getCollections, {
  getCollectionStats,
} from "@/features/admin/collections/lib/apis/getCollectionsServer";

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
    order: (params.order as "asc" | "desc") || "desc",
    status: params.status as string,
    search: params.search as string,
  });

  const collectionStatsResponse = getCollectionStats();

  return (
    <div className="">
      <CollectionsListPage
        collectionsResponse={collectionsResponse.data}
        collectionStatsResponse={collectionStatsResponse}
      />
    </div>
  );
}
