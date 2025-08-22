import ViewCollectionPage from "@/features/admin/collections/components/ViewCollectionPage";
import { getCollectionById } from "@/features/admin/collections/lib/apis/getCollectionsServer";

interface PageProps {
  params: {
    id: string;
  };
}

export default async function Page({ params }: PageProps) {
  const { id } = params;
  const response = await getCollectionById(id);

  return <ViewCollectionPage collection={response.data} />;
}
