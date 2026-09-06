"use client";

import {
  IOrderSelectorProps,
  IOrderStatusCount,
  OrderDetailsProps,
} from "../types";
import { IInvoiceSettings } from "@/features/admin/invoice/types/invoice.types";
import FilterComponent from "./FilterComponent";
import { OrderDetailsTable } from "./OrderDetailsTable";
import OrderStatusButtons from "./OrderStatusButtons";
import { useEffect, useState } from "react";
import { useProgressiveOrders } from "../hooks/useProgressiveOrders";

const OrderPage = ({
  data,
  total,
  page,
  employee,
  allProductOptions,
  allOrderTag,
  allOrderSources,
  orderStatusCount,
  invoiceSettings,
  siteConfig,
  queryString,
}: {
  data: OrderDetailsProps[];
  total: number;
  page: number;
  employee: IOrderSelectorProps[];
  allProductOptions: IOrderSelectorProps[];
  allOrderTag: IOrderSelectorProps[];
  allOrderSources: IOrderSelectorProps[];
  orderStatusCount: IOrderStatusCount[];
  invoiceSettings?: IInvoiceSettings;
  siteConfig?: any;
  queryString?: any;
}) => {
  const [mounted, setMounted] = useState(false);
  const progressive = useProgressiveOrders(data);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div
      className={`transition-opacity duration-200 ${
        mounted ? "opacity-100" : "opacity-0"
      }`}
    >
      <FilterComponent
        employee={employee}
        allProductOptions={allProductOptions}
        allOrderTag={allOrderTag}
        allOrderSources={allOrderSources}
        data={data}
        queryString={queryString}
      />
      <OrderStatusButtons orderStatusCount={orderStatusCount} />
      {progressive.error && (
        <div role="alert" className="p-3 text-red-700">
          {progressive.error}{" "}
          <button onClick={progressive.retry} className="underline">
            Retry
          </button>
        </div>
      )}
      <OrderDetailsTable
        data={progressive.data}
        employee={employee}
        total={total}
        page={page}
        invoiceSettings={invoiceSettings}
        siteConfig={siteConfig}
        refreshKey={data}
        onVisibleOrdersChange={progressive.onVisibleOrdersChange}
        ensureCompleteOrders={progressive.ensureCompleteOrders}
      />
    </div>
  );
};

export default OrderPage;
