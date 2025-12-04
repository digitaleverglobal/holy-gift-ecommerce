import { Suspense } from "react";
import {
  getOrderTagsServer,
  getOrderSourcesServer,
} from "@/features/admin/orders/lib/api/getOrderTagsServer";
import PreOrderForm from "@/features/admin/preOrder/components/pre-order-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

// Make this page dynamic since it uses cookies
export const dynamic = "force-dynamic";

async function CreatePreOrderContent() {
  try {
    // Fetch required data
    const [orderTagsData, orderSourcesData] = await Promise.all([
      getOrderTagsServer(),
      getOrderSourcesServer(),
    ]);
    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Pre-Orders", href: "/admin/pre-orders" },
      { label: "Create", href: "/admin/pre-orders/create" },
    ];
    return (
      <>
        <Breadcrumbs items={breadcrumbsItems} />
        {/* <StrictUserPermissionsWrapper permissionCode={PERMISSIONS.ORDER.PRE_ORDER}> */}
        <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.PRE_ORDER}>
          <PreOrderForm
            orderSources={orderSourcesData.data || []}
            orderTags={orderTagsData.data || []}
          />
        </StrictUserPermissionsWrapper>
        {/* </StrictUserPermissionsWrapper> */}
      </>
    );
  } catch (error) {
    console.error("Error loading create pre-order page:", error);
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Create Pre-Order</h1>
            <p className="text-muted-foreground">
              Add a new pre-order to the system
            </p>
          </div>
        </div>
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            Failed to load form data. Please try again.
          </p>
        </div>
      </div>
    );
  }
}

function CreatePreOrderSkeleton() {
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

export default function CreatePreOrderPage() {
  return (
    <Suspense fallback={<CreatePreOrderSkeleton />}>
      <CreatePreOrderContent />
    </Suspense>
  );
}
