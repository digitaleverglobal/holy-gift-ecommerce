import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { ProductDetailReportPage } from "@/features/admin/Reports/Products/components/ProductDetailReportPage";
import { getProductDetailReportServer } from "@/features/admin/Reports/Products/lib/api/getProductsReportServer";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id: variantId } = await params;
  const queryParams = await searchParams;

  // Fetch product detail report data
  let reportData = undefined;
  try {
    const response = await getProductDetailReportServer(variantId, {
      startDate: queryParams.startDate as string,
      endDate: queryParams.endDate as string,
    });

    if (response?.success) {
      reportData = response.data;
    }
  } catch (error) {
    console.error("Error fetching product detail report:", error);
  }

  // Build return URL with current filters
  const returnParams = new URLSearchParams();
  Object.entries(queryParams).forEach(([key, value]) => {
    if (value && typeof value === "string" && key !== "id") {
      returnParams.set(key, value);
    }
  });
  const returnUrl = returnParams.toString()
    ? `/admin/reports/products?${returnParams.toString()}`
    : "/admin/reports/products";

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Reports", href: "/admin/reports" },
    {
      label: "Products Report",
      href: "/admin/reports/products",
    },
    {
      label: reportData ? reportData.product.title : "Product Detail",
      href: "",
    },
  ];

  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.REPORT.PRODUCTS}>
        <Breadcrumbs items={breadcrumbsItems} />

        {reportData ? (
          <ProductDetailReportPage reportData={reportData} />
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">
              Unable to load product detail report data.
            </p>
          </div>
        )}
      </StrictUserPermissionsWrapper>
    </>
  );
}
