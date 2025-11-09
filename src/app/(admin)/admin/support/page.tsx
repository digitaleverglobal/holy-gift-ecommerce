// app/admin/support/page.tsx
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import SupportLoading from "@/features/admin/support/components/skeletons/SupportLoading";
import SupportPage from "@/features/admin/support/components/SupportPage";
import getSupports, {
  getSupportCategoriesSummaryV2,
  getSupportCategoriesV2,
  getSupportTicketsSummaryV2,
} from "@/features/admin/support/lib/api/getSupportsServer";
import { getServerAuthSession } from "@/lib/authOptions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const supportsResponse = await getSupports({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
    status: params.status as string,
    priority: params.priority as string,
    category: params.category as string,
    search: params.search as string,
  });
  // Add support for categories tab
  const supportCategoryResponse = await getSupportCategoriesV2({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
    status: (params.status as "active" | "inactive" | "all") || "",
    search: params.search as string,
  });

  // const supportCategoryResponse = getSupportCategoriesV2();
  const supportSummaryResponse = getSupportTicketsSummaryV2();
  const supportCategorySummaryResponse = getSupportCategoriesSummaryV2();
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Support",
      href: "/admin/support",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  // console.log(supportsResponse, "<supportsResponse>");
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
        <Breadcrumbs items={breadcrumbsItems} />
        <SupportPage
          supportsResponse={supportsResponse.data}
          supportSummaryResponse={supportSummaryResponse}
          supportCategoryResponse={supportCategoryResponse.data}
          supportCategorySummaryResponse={supportCategorySummaryResponse}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
}
