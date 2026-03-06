import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import AgentIncentiveReports from "@/features/admin/agent-incentive/components/AgentIncentiveReports";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const breadcrumbsItems = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Agent Incentive", href: "/admin/agent-incentive/reports" },
  { label: "Reports", href: "/admin/agent-incentive/reports" },
];

const AgentIncentiveReportsPage = () => {
  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.AGENT_INCENTIVE.VIEW_REPORTS}
    >
      <Breadcrumbs items={breadcrumbsItems} />
      <AgentIncentiveReports />
    </StrictUserPermissionsWrapper>
  );
};

export default AgentIncentiveReportsPage;
