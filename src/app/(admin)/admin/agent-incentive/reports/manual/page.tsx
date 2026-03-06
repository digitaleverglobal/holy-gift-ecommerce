import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import ManualIncentiveReport from "@/features/admin/agent-incentive/components/ManualIncentiveReport";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const breadcrumbsItems = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Agent Incentive", href: "/admin/agent-incentive/reports" },
  { label: "Reports", href: "/admin/agent-incentive/reports" },
  { label: "Manual Report", href: "/admin/agent-incentive/reports/manual" },
];

const ManualIncentiveReportPage = () => {
  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.AGENT_INCENTIVE.VIEW_REPORTS}
    >
      <Breadcrumbs items={breadcrumbsItems} />
      <ManualIncentiveReport />
    </StrictUserPermissionsWrapper>
  );
};

export default ManualIncentiveReportPage;
