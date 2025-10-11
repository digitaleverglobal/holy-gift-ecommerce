import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import CreateStaticPageForm from "@/features/admin/static-page/components/CreateStaticPageForm";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Content Management", href: "/admin/content-management" },
    {
      label: "Static Pages",
      href: "/admin/content-management/static-pages",
    },
    {
      label: "Create New Page",
      href: "/admin/content-management/static-pages/create",
    },
  ];

  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  return (
    <>
      <AccessWrapperNew
        permissionCode={PERMISSIONS.CONTENT_MANAGEMENT.MANAGE}
        loader={<div className="p-4">Loading...</div>}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <CreateStaticPageForm />
      </AccessWrapperNew>
    </>
  );
};

export default page;
