import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import AgentIncentiveReports from "@/features/admin/agent-incentive/components/AgentIncentiveReports";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const AgentIncentiveReportsPage = () => {
  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.AGENT_INCENTIVE.VIEW_REPORTS}
    >
      <AgentIncentiveReports />
    </StrictUserPermissionsWrapper>
  );
};

export default AgentIncentiveReportsPage;
