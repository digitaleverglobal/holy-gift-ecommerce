import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import React from "react";
import ReturnCollectionManager from "@/features/admin/return-collection/components/ReturnCollectionManager";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Return Collection",
      href: "",
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs items={breadcrumbsItems} />

      {/* Return Collection Manager Component */}
      <ReturnCollectionManager />
    </div>
  );
};

export default page;
