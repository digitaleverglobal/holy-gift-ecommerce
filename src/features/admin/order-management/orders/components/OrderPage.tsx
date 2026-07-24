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
import api from "@/lib/api";
import { fetchBatchFraudCheck, FraudCheckResult } from "@/lib/api/fraud-check";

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
  const [notesData, setNotesData] = useState<Record<string, any[]>>({});
  const [courierHistoryData, setCourierHistoryData] = useState<Record<string, FraudCheckResult>>({});

  // Batch fetch notes for all visible orders
  useEffect(() => {
    const fetchAllNotes = async () => {
      if (!data || data.length === 0) {
        setNotesData({});
        return;
      }

      const orderIds = data.map(order => order._id).filter(Boolean).join(',');
      if (!orderIds) {
        setNotesData({});
        return;
      }

      try {
        const response = await api.get(
          `/order-management/stuff-note?orderIds=${orderIds}&noteType=staff_note`
        );
        // Response: { success: true, data: { data: notesByOrder } }
        const notesByOrder = response.data?.data?.data;
        if (notesByOrder && typeof notesByOrder === 'object') {
          setNotesData(notesByOrder);
        } else {
          setNotesData({});
        }
      } catch (error) {
        console.error('Error fetching batch notes:', error);
        setNotesData({});
      }
    };

    fetchAllNotes();
  }, [data]); // Re-fetch when data changes

  // Batch fetch courier history (fraud check) for all visible orders
  useEffect(() => {
    const fetchAllCourierHistory = async () => {
      if (!data || data.length === 0) {
        setCourierHistoryData({});
        return;
      }

      // Collect unique phone numbers from all orders
      const phoneNumbers = data
        .map(order => order.customer?.phone)
        .filter(Boolean) as string[];

      if (phoneNumbers.length === 0) {
        setCourierHistoryData({});
        return;
      }

      try {
        const resultMap = await fetchBatchFraudCheck(phoneNumbers, 10);
        // Convert Map to Record indexed by phone number
        const historyRecord: Record<string, FraudCheckResult> = {};
        resultMap.forEach((value, key) => {
          historyRecord[key] = value;
        });
        setCourierHistoryData(historyRecord);
      } catch (error) {
        console.error('Error fetching batch courier history:', error);
        setCourierHistoryData({});
      }
    };

    fetchAllCourierHistory();
  }, [data]); // Re-fetch when data changes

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
      <OrderDetailsTable
        data={data}
        employee={employee}
        total={total}
        page={page}
        invoiceSettings={invoiceSettings}
        siteConfig={siteConfig}
        notesData={notesData}
        courierHistoryData={courierHistoryData}
      />
    </div>
  );
};

export default OrderPage;
