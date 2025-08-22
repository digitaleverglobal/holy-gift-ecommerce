import EditCollectionPage from "@/features/admin/collections/components/EditCollectionPage";
import { getCollectionById } from "@/features/admin/collections/lib/apis/getCollectionsServer";
import React from "react";

interface PageProps {
  params: {
    id: string;
  };
}

const page = async ({ params }: PageProps) => {
  const { id } = params;
  const response = await getCollectionById(id);
  return <EditCollectionPage collection={response.data} />;
};

export default page;
