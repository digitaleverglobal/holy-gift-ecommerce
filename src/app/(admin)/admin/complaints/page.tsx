// app/admin/complaints/page.tsx
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import ComplaintPage from "@/features/admin/support/complaint/components/ComplaintPage";
import type {
  ComplaintFilters,
  SLAPriority,
  SupportPriority,
  SupportStatus,
} from "@/features/admin/support/complaint/types/complaint.types";
import { getServerAuthSession } from "@/lib/authOptions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Support", href: "/admin/support" },
    {
      label: "Complaint Management",
      href: "/admin/complaints",
    },
  ];

  // Pass search params to client component for client-side data fetching
  const initialParams: ComplaintFilters = {
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
    status: params.status as SupportStatus,
    priority: params.priority as SupportPriority,
    sla_priority: params.sla_priority as SLAPriority,
    ticket_type: "complaint",
    team: params.team as string,
    escalation_level: params.escalation_level
      ? parseInt(params.escalation_level as string)
      : undefined,
    sla_breached: params.sla_breached
      ? params.sla_breached === "true"
      : undefined,
  };

  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <StrictUserPermissionsWrapper
        permission={[
          PERMISSIONS.COMPLAINT.VIEW,
          PERMISSIONS.COMPLAINT.VIEW_OWN,
          PERMISSIONS.COMPLAINT.VIEW_ALL,
        ]}
      >
        <ComplaintPage initialParams={initialParams} />
      </StrictUserPermissionsWrapper>
    </>
  );
}
