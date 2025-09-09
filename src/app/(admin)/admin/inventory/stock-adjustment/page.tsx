import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StockAdjustmentDataTable } from "@/features/admin/stock-adjustment/components/StockAdjustmentDataTable";
import getStock from "@/features/admin/stock-adjustment/lib/getStockAdjustment";
import React from "react";

const page = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Stock Adjustments",
      href: "/admin/inventory/stock-adjustment",
    },
  ];
  const params = await searchParams;

  const stockAdjustments = await getStock({
    page: params.page && params.page !== "undefined" ? Number(params.page) : 1,
    limit:
      params.limit && params.limit !== "undefined" ? Number(params.limit) : 10,
    start_date:
      params.start_date && params.start_date !== "undefined"
        ? String(params.start_date)
        : undefined,
    end_date:
      params.end_date && params.end_date !== "undefined"
        ? String(params.end_date)
        : undefined,
    type:
      params.type && params.type !== "undefined"
        ? String(params.type)
        : undefined,
  });

  // const mappedData = stockAdjustments?.data.adjustments.map(
  //   (adjustment: any) => ({
  //     _id: adjustment._id, // or adjustment._id if you want
  //     date: adjustment.created_at,
  //     items: adjustment.items.length,
  //     addedBy: adjustment.added_by?.name ?? "N/A",
  //     note: adjustment.note,
  //     products: adjustment.items.map((item: any) => ({
  //       name: item.product_variant_id?.name,
  //       adjustmentType: item.adjustment_type,
  //     })),
  //   })
  // );
  // console.log(stockAdjustments?.data.adjustments);
  // console.log("mappedData", mappedData);
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <StockAdjustmentDataTable
        data={stockAdjustments?.data.adjustments}
        total={stockAdjustments.data.pagination?.total || 0}
        page={stockAdjustments.data.pagination?.page || 0}
        limit={stockAdjustments.data.pagination?.limit || 0}
        totalPages={stockAdjustments.data.pagination?.totalPages || 0}
      />
    </div>
  );
};

export default page;
