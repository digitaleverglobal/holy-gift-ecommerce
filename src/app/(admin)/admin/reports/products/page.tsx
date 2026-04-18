import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { ProductsReportPage } from "@/features/admin/Reports/Products/components/ProductsReportPage";
import { getProductsReportServer } from "@/features/admin/Reports/Products/lib/api/getProductsReportServer";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import React from "react";

const page = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  const params = await searchParams;

  // Fetch products report data
  let reportData = undefined;
  try {
    const response = await getProductsReportServer({
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 10,
      sort: (params.sort as string) || "available_stock",
      order: (params.order as "asc" | "desc") || "desc",
      search: params.search as string,
      category: params.category as string,
      brand: params.brand as string,
      stock_status: (params.stock_status as any) || "all",
    });

    if (response?.success) {
      reportData = response.data;
    }
  } catch (error) {
    console.error("Error fetching products report:", error);
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Reports", href: "/admin/reports" },
    {
      label: "Products Report",
      href: "/admin/reports/products",
    },
  ];

  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.REPORT.PRODUCTS}>
        <Breadcrumbs items={breadcrumbsItems} />
        {reportData ? (
          <ProductsReportPage reportData={reportData} />
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">
              Unable to load products report data.
            </p>
          </div>
        )}
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
