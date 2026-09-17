// app/admin/promotion-management/spin-and-win/page.tsx
import React from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { getServerAuthSession } from "@/lib/authOptions";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { SpinAndWinPage } from "@/features/admin/spin-and-win/components/SpinAndWinPage";

const Page = async () => {
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Spin & Win", href: "/admin/promotion-management/spin-and-win" },
  ];

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.SPIN_AND_WIN.VIEW}>
      <Breadcrumbs items={breadcrumbsItems} />
      <SpinAndWinPage />
    </StrictUserPermissionsWrapper>
  );
};

export default Page;
