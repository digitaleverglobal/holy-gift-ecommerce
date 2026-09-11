"use client";

// Reuse the order table with links to COD change details.
import { OrderDetailsTable } from "../../orders/components/OrderDetailsTable";
import { IOrderSelectorProps, OrderDetailsProps } from "../../orders/types";
import { IInvoiceSettings } from "@/features/admin/invoice/types/invoice.types";

interface CODChangeOrderDetailsTableProps {
  employee: IOrderSelectorProps[];
  data: OrderDetailsProps[];
  total: number;
  page: number;
  invoiceSettings?: IInvoiceSettings;
  siteConfig?: any;
}

export function CODChangeOrderDetailsTable({
  data,
  employee,
  total,
  page,
  invoiceSettings,
  siteConfig,
}: CODChangeOrderDetailsTableProps) {
  return (
    <OrderDetailsTable
      data={data}
      employee={employee}
      total={total}
      page={page}
      invoiceSettings={invoiceSettings}
      siteConfig={siteConfig}
      orderDetailsBasePath="/admin/order-management/cod-change"
    />
  );
}
