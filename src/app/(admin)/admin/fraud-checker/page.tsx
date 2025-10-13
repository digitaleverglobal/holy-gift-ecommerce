import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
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
      <AccessWrapperNew
        permissionCode={PERMISSIONS.OTHERS.FRAUD_CHECKER}
        loader={<div>Loading...</div>}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <FraudCheckerPage />
      </AccessWrapperNew>
    </div>
  );
};

export default page;
