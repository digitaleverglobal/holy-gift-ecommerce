import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import FraudCheckerPage from "@/features/admin/fraud-checker/components/FraudCheckerPage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Fraud Checker", href: "/admin/fraud-checker" },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <FraudCheckerPage />
    </div>
  );
};

export default page;
