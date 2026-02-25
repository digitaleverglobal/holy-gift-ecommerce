import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import AgentIncentiveSettings from "@/features/admin/agent-incentive/components/AgentIncentiveSettings";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const AgentIncentiveSettingsPage = () => {
  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.AGENT_INCENTIVE.VIEW_SETTINGS}
    >
      <AgentIncentiveSettings />
    </StrictUserPermissionsWrapper>
  );
};

export default AgentIncentiveSettingsPage;
