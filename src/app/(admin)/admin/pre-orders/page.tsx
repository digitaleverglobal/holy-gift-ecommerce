import { Suspense } from "react";
import {
  getPreOrdersServer,
  getAdminsServer,
} from "@/features/admin/preOrder/lib/api/getPreOrdersServer";
import {
  getOrderTagsServer,
  getOrderSourcesServer,
} from "@/features/admin/orders/lib/api/getOrderTagsServer";
import PreOrderPage from "@/features/admin/preOrder/components/pre-order-page";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

// Make this page dynamic since it uses searchParams
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: {
    page?: string;
    limit?: string;
    search?: string;
    created_from?: string;
    created_to?: string;
    confirmed_from?: string;
    confirmed_to?: string;
    followup_from?: string;
    followup_to?: string;
    followup_status?: string;
    is_star_lead?: string;
    assigned_to?: string;
    order_source?: string;
    order_tag?: string;
    min_order_count?: string;
  };
}

async function PreOrdersPageContent({ searchParams }: PageProps) {
  try {
    // Fetch data in parallel
    const [preOrdersData, orderTagsData, orderSourcesData, adminsData] =
      await Promise.all([
        getPreOrdersServer({
          page: searchParams.page ? parseInt(searchParams.page) : 1,
          limit: searchParams.limit ? parseInt(searchParams.limit) : 10,
          search: searchParams.search,
          created_from: searchParams.created_from,
          created_to: searchParams.created_to,
          confirmed_from: searchParams.confirmed_from,
          confirmed_to: searchParams.confirmed_to,
          followup_from: searchParams.followup_from,
          followup_to: searchParams.followup_to,
          followup_status: searchParams.followup_status,
          is_star_lead: searchParams.is_star_lead,
          assigned_to: searchParams.assigned_to,
          order_source: searchParams.order_source,
          order_tag: searchParams.order_tag,
          min_order_count: searchParams.min_order_count,
        }),
        getOrderTagsServer(),
        getOrderSourcesServer(),
        getAdminsServer(),
      ]);
    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Pre-Orders", href: "/admin/pre-orders" },
    ];

    return (
      <>
        <Breadcrumbs items={breadcrumbsItems} />
        {/* <StrictUserPermissionsWrapper permissionCode={PERMISSIONS.ORDER.PRE_ORDER}> */}
        <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.PRE_ORDER}>
          <PreOrderPage
            initialData={preOrdersData.data}
            orderSources={orderSourcesData.data || []}
            orderTags={orderTagsData.data || []}
            admins={adminsData.data?.users || []}
          />
        </StrictUserPermissionsWrapper>
        {/* </StrictUserPermissionsWrapper> */}
      </>
    );
  } catch (error) {
    console.error("Error loading pre-orders page:", error);
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Pre Orders</h1>
            <p className="text-muted-foreground">
              Manage and track your pre-orders
            </p>
          </div>
        </div>
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            Failed to load pre-orders. Please try again.
          </p>
        </div>
      </div>
    );
  }
}

function PreOrdersPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>

      {/* Filter skeleton */}
      <div className="border rounded-lg p-4 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-8 w-20" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>

      {/* Table skeleton */}
      <div className="border rounded-lg">
        <div className="p-4 space-y-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Page({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<PreOrdersPageSkeleton />}>
      <PreOrdersPageContent searchParams={searchParams} />
    </Suspense>
  );
}
