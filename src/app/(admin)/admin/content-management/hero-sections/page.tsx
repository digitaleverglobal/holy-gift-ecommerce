import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { HeroSectionSkeleton } from "@/features/admin/hero-section/components/HeroSectionSkeleton";
import { HeroSectionPage } from "@/features/admin/hero-section/components/HeroSectionPage";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React, { Suspense } from "react";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Content Management", href: "/admin/content-management" },
    { label: "Hero Sections", href: "/admin/content-management/hero-sections" },
  ];

  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  return (
    <AccessWrapperNew
      permissionCode={PERMISSIONS.CONTENT_MANAGEMENT.MANAGE} // Using existing permission for now
      loader={<HeroSectionSkeleton />}
    >
      <Breadcrumbs items={breadcrumbsItems} />
      <Suspense fallback={<HeroSectionSkeleton />}>
        <HeroSectionPage />
      </Suspense>
    </AccessWrapperNew>
  );
}
