import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import AgentIncentiveSettings from "@/features/admin/agent-incentive/components/AgentIncentiveSettings";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const breadcrumbsItems = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Agent Incentive", href: "/admin/agent-incentive/reports" },
  { label: "Settings", href: "/admin/agent-incentive/settings" },
];

const AgentIncentiveSettingsPage = () => {
  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.AGENT_INCENTIVE.VIEW_SETTINGS}
    >
      <Breadcrumbs items={breadcrumbsItems} />
      <AgentIncentiveSettings />
    </StrictUserPermissionsWrapper>
  );
};

export default AgentIncentiveSettingsPage;
