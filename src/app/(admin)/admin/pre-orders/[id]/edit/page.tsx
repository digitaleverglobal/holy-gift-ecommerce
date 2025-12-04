import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  getPreOrderDetailsServer,
  getAdminsServer,
} from "@/features/admin/preOrder/lib/api/getPreOrdersServer";
import {
  getOrderTagsServer,
  getOrderSourcesServer,
} from "@/features/admin/orders/lib/api/getOrderTagsServer";
import { Skeleton } from "@/components/ui/skeleton";
import PreOrderEditForm from "@/features/admin/preOrder/components/pre-order-edit-form";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

interface PageProps {
  params: { id: string };
}

async function EditPreOrderContent({ params }: PageProps) {
  try {
    const { id } = await params;

    // Fetch data in parallel
    const [preOrderDetailsData, orderTagsData, orderSourcesData, adminsData] =
      await Promise.all([
        getPreOrderDetailsServer(id),
        getOrderTagsServer(),
        getOrderSourcesServer(),
        getAdminsServer(),
      ]);
    if (!preOrderDetailsData.success || !preOrderDetailsData.data) {
      notFound();
    }
    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Pre-Orders", href: "/admin/pre-orders" },
      {
        label: `Edit `,
        href: `/admin/pre-orders/${preOrderDetailsData.data.preOrder._id}/edit`,
      },
    ];
    return (
      <>
        <Breadcrumbs items={breadcrumbsItems} />
        <StrictUserPermissionsWrapper
          permissionCode={PERMISSIONS.ORDER.PRE_ORDER}
        >
          <PreOrderEditForm
            preOrderData={preOrderDetailsData.data}
            orderSources={orderSourcesData.data || []}
            orderTags={orderTagsData.data || []}
            admins={adminsData.data?.users || []}
          />
        </StrictUserPermissionsWrapper>
      </>
    );
  } catch (error) {
    console.error("Error loading pre-order edit page:", error);
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Edit Pre-Order</h1>
            <p className="text-muted-foreground">
              Update pre-order information
            </p>
          </div>
        </div>
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            Failed to load pre-order data. Please try again.
          </p>
        </div>
      </div>
    );
  }
}

function EditPreOrderSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </div>
        <Skeleton className="h-10 w-20" />
      </div>

      {/* Customer Information Card */}
      <div className="border rounded-lg p-6 space-y-4">
        <Skeleton className="h-6 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-20 w-full" />
      </div>

      {/* Pre-order Details Card */}
      <div className="border rounded-lg p-6 space-y-4">
        <Skeleton className="h-6 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>

      {/* Products Card */}
      <div className="border rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-10 w-36" />
        </div>
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  );
}

export default function EditPreOrderPage({ params }: PageProps) {
  return (
    <Suspense fallback={<EditPreOrderSkeleton />}>
      <EditPreOrderContent params={params} />
    </Suspense>
  );
}
