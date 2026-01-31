import { Metadata } from "next";
import { POSSessionsPage } from "@/features/admin/pos/components/POSSessionsPage";
import getPOSSessions from "@/features/admin/pos/lib/api/posSessionsListServiceServer";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";

export const metadata: Metadata = {
  title: "POS | Admin",
  description: "Point of Sale system",
};

export default async function POSPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  const sessionsResponse = await getPOSSessions({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    status: params.status as string,
  });

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "POS", href: "/admin/pos" },
  ];

  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.POS}>
      <Breadcrumbs items={breadcrumbsItems} />
      <POSSessionsPage
        sessionsResponse={sessionsResponse.data}
        showPOSButton={true}
      />
    </StrictUserPermissionsWrapper>
  );
}
