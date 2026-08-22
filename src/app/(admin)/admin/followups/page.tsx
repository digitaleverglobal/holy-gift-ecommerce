import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { IFollowUpFilters } from "@/features/admin/followups/types";
import FollowUpsClient from "@/features/admin/followups/components/FollowUpsClient";
import { getAllFollowup } from "@/features/admin/followups/server/getAllFollowup";
import { getFollowupFilterData } from "@/features/admin/followups/server/getFollowupFilter";
import { startOfDay, format } from "date-fns";
import { getServerAuthSession } from "@/lib/authOptions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const breadcrumbs = [
    { label: "Admin", href: "/admin/dashboard" },
    { label: "Follow Ups", href: "/admin/followups" },
  ];

  // Await searchParams
  const params = await searchParams;

  // Get user session to check role
  const session = await getServerAuthSession();
  const currentUser = session?.user as any;
  const isSuperAdmin = currentUser?.role === "superadmin";

  // Build filters from URL params with default today's date
  const today = format(startOfDay(new Date()), "yyyy-MM-dd");

  const initialFilters: IFollowUpFilters = {
    followup_date_from: (params.followup_date_from as string) || today,
    followup_date_to: (params.followup_date_to as string) || today,
    delivered_at: params.delivered_at as string,
    status: params.status as string,
    product: params.product as string,
    // Only allow employee filter for superadmin
    employee: isSuperAdmin ? (params.employee as string) : undefined,
    tag: params.tag as string,
    search: params.search as string,
    // Phase 6: New filters
    skip_followup: params.skip_followup as string,
    is_birthday_followup: params.is_birthday_followup as string,
    page: params.page ? parseInt(params.page as string) : 1,
    limit: params.limit ? parseInt(params.limit as string) : 10,
  };

  // Fetch follow-ups with filters (default: today's date)
  const followupsResult = await getAllFollowup(initialFilters);
  // Fetch filter data (employees, products, tags)
  const filterDataResult = await getFollowupFilterData();

  const followups = followupsResult.success
    ? followupsResult.data?.followups || []
    : [];
  const pagination = followupsResult.success
    ? followupsResult.data?.pagination || {
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      }
    : {
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      };

  // Transform filter data for client component
  const employees = filterDataResult.success
    ? filterDataResult.data?.employees.map((emp) => ({
        label: emp.name || emp.email,
        value: emp._id,
      })) || []
    : [];

  const products = filterDataResult.success
    ? filterDataResult.data?.products.map((prod) => ({
        label: `${prod.product_title} (${prod.SKU})`,
        value: prod._id,
      })) || []
    : [];

  const tags = filterDataResult.success
    ? filterDataResult.data?.tags.map((tag) => ({
        label: tag.name,
        value: tag._id,
      })) || []
    : [];

  const initialPagination = {
    currentPage: pagination.page,
    totalPages: pagination.totalPages,
    totalItems: pagination.total,
    itemsPerPage: pagination.limit,
  };

  return (
    <div className="container mx-auto py-6">
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.FOLLOW_UPS.FOLLOW_UPS}
      >
        <Breadcrumbs items={breadcrumbs} />

        <div className="mt-6">
          <FollowUpsClient
            initialFollowups={followups}
            initialFilters={initialFilters}
            initialPagination={initialPagination}
            employees={employees}
            products={products}
            tags={tags}
            isSuperAdmin={isSuperAdmin}
          />
        </div>
      </StrictUserPermissionsWrapper>
    </div>
  );
}
