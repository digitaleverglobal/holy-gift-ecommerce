import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import FraudCheckerPage from "@/features/admin/fraud-checker/components/FraudCheckerPage";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Fraud Checker", href: "/admin/fraud-checker" },
  ];
  return (
    <div>
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.OTHERS.FRAUD_CHECKER}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <FraudCheckerPage />
      </StrictUserPermissionsWrapper>
    </div>
  );
};

export default page;
