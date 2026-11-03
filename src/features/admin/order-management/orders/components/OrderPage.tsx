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
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useProgressiveOrders } from "../hooks/useProgressiveOrders";
import { useChunkedOrders } from "../hooks/useChunkedOrders";

const OrderPage = ({
  data,
  total,
  page,
  limit = 10,
  chunked = false,
  loadFailed = false,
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
  limit?: number;
  // The server rendered only the first chunk of a large page.
  chunked?: boolean;
  // The order list request failed or timed out on the server.
  loadFailed?: boolean;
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
  const router = useRouter();
  // Tab, filter, search and page changes are URL navigations that re-render
  // the page on the server. Running them in this transition keeps
  // `isNavigating` true until the new orders arrive, so the table can show
  // that data is coming instead of sitting on the old rows.
  const [isNavigating, startNavigation] = useTransition();
  const chunks = useChunkedOrders({
    initial: data,
    total,
    page,
    limit,
    queryString: queryString || "",
    enabled: chunked && !loadFailed,
  });
  const progressive = useProgressiveOrders(chunks.rows, data);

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
        startNavigation={startNavigation}
      />
      <OrderStatusButtons orderStatusCount={orderStatusCount} />
      {chunks.loading && (
        <div role="status" className="px-3 py-2 text-sm text-gray-700">
          <div className="flex justify-between">
            <span>
              Loading orders… {chunks.loaded} of {chunks.expected}
            </span>
            <span className="text-xs text-gray-500">
              Select all is available once every order has loaded
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full rounded bg-gray-200">
            <div
              className="h-1.5 rounded bg-primary transition-all"
              style={{
                width: `${Math.round(
                  (chunks.loaded / Math.max(chunks.expected, 1)) * 100,
                )}%`,
              }}
            />
          </div>
        </div>
      )}
      {chunks.error && (
        <div role="alert" className="p-3 text-red-700">
          {chunks.error} ({chunks.loaded} of {chunks.expected} loaded){" "}
          <button onClick={chunks.retry} className="underline">
            Retry
          </button>
        </div>
      )}
      {progressive.error && (
        <div role="alert" className="p-3 text-red-700">
          {progressive.error}{" "}
          <button onClick={progressive.retry} className="underline">
            Retry
          </button>
        </div>
      )}
      {loadFailed ? (
        <div
          role="alert"
          className="rounded-md border bg-white/70 p-6 text-center text-red-700"
        >
          <p className="font-medium">Couldn&apos;t load orders.</p>
          <p className="mt-1 text-sm text-gray-600">
            The request failed or took too long. This does not mean there are
            no orders.
          </p>
          <button
            onClick={() => router.refresh()}
            className="mt-3 rounded border px-3 py-1 text-sm underline"
          >
            Retry
          </button>
        </div>
      ) : (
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
          selectAllDisabled={!chunks.complete}
          isNavigating={isNavigating}
          startNavigation={startNavigation}
        />
      )}
    </div>
  );
};

export default OrderPage;
