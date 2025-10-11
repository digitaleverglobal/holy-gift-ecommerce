import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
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
    { label: "Content Management", href: "/admin/content-management" },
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
        <AccessWrapperNew
          permissionCode={PERMISSIONS.CONTENT_MANAGEMENT.MANAGE}
          loader={<div className="p-4">Loading...</div>}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <StaticPagesListPage
            staticPages={staticPagesData.data.static_pages}
          />
        </AccessWrapperNew>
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
