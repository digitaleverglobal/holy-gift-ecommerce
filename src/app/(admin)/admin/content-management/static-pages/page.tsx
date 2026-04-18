import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import StaticPagesListPage from "@/features/admin/static-page/components/StaticPagesListPage";
import getStaticPages from "@/features/admin/static-page/lib/getStaticPages";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    sort?: string;
    order?: string;
    search?: string;
    status?: string;
  }>;
}

const page = async ({ searchParams }: PageProps) => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Static Pages",
      href: "/admin/content-management/static-pages",
    },
  ];

  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  try {
    const resolvedSearchParams = await searchParams;
    const staticPagesData = await getStaticPages(resolvedSearchParams);

    return (
      <>
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.CONTENT_MANAGEMENT.MANAGE}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <StaticPagesListPage
            staticPages={staticPagesData.data.static_pages}
          />
        </StrictUserPermissionsWrapper>
      </>
    );
  } catch (error) {
    console.error("Error fetching static pages:", error);
    return (
      <div className="p-4">
        <p className="text-red-600">
          Failed to load static pages. Please try again.
        </p>
      </div>
    );
  }
};

export default page;
