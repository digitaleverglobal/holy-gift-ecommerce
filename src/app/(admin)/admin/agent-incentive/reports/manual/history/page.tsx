import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import ManualIncentiveHistory from "@/features/admin/agent-incentive/components/ManualIncentiveHistory";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const breadcrumbsItems = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Agent Incentive", href: "/admin/agent-incentive/reports" },
  { label: "Reports", href: "/admin/agent-incentive/reports" },
  {
    label: "Manual History",
    href: "/admin/agent-incentive/reports/manual/history",
  },
];

const ManualIncentiveHistoryPage = () => {
  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.AGENT_INCENTIVE.VIEW_REPORTS}
    >
      <Breadcrumbs items={breadcrumbsItems} />
      <ManualIncentiveHistory />
    </StrictUserPermissionsWrapper>
  );
};

export default ManualIncentiveHistoryPage;
