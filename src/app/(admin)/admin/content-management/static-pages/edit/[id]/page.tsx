import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import EditStaticPageForm from "@/features/admin/static-page/components/EditStaticPageForm";
import { getStaticPageById } from "@/features/admin/static-page/lib/getStaticPages";
import { getServerAuthSession } from "@/lib/authOptions";
import { notFound } from "next/navigation";
import React from "react";

interface PageProps {
  params: {
    id: string;
  };
}

const page = async ({ params }: PageProps) => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Content Management", href: "/admin/content-management" },
    {
      label: "Static Pages",
      href: "/admin/content-management/static-pages",
    },
    {
      label: "Edit Page",
      href: `/admin/content-management/static-pages/edit/${params.id}`,
    },
  ];

  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  try {
    const staticPageData = await getStaticPageById(params.id);

    if (!staticPageData.success || !staticPageData.data) {
      notFound();
    }

    return (
      <>
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.CONTENT_MANAGEMENT.MANAGE}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <EditStaticPageForm pageData={staticPageData.data} />
        </StrictUserPermissionsWrapper>
      </>
    );
  } catch (error) {
    console.error("Error fetching static page:", error);
    notFound();
  }
};

export default page;
