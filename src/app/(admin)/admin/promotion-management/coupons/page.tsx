// app/admin/promotion-management/coupons/page.tsx
import React from "react";
import CouponsPage from "@/features/admin/coupons/components/CouponsPage";
import { getCoupons } from "@/features/admin/coupons/lib/api/getCoupons";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { getServerAuthSession } from "@/lib/authOptions";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import CouponsLoading from "@/features/admin/coupons/components/CouponsLoading";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const Page = async ({ searchParams }: PageProps) => {
  // Await searchParams before using
  const params = await searchParams;
  const page = params.page ? Number(params.page) : 1;
  const limit = params.limit ? Number(params.limit) : 10;
  const sort = typeof params.sort === "string" ? params.sort : "created_at";
  const order =
    params.order === "asc" || params.order === "desc" ? params.order : "desc";
  const search = typeof params.search === "string" ? params.search : undefined;
  const status = typeof params.status === "string" ? params.status : undefined;
  const discount_type =
    typeof params.discount_type === "string" ? params.discount_type : undefined;

  const couponsData = await getCoupons({
    page,
    limit,
    sort,
    order,
    search,
    status,
    discount_type,
  });
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Coupons",
      href: "/admin/promotion-management/coupons/coupons-list",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapper
        user={session.user}
        permissionCode={PERMISSIONS.COUPONS.VIEW}
        loader={<CouponsLoading />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <CouponsPage couponsData={couponsData.data} />
      </AccessWrapper>
    </>
  );
};

export default Page;
