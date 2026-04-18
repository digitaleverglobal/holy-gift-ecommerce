"use client";

import React, { useState, useMemo } from "react";
import { subWeeks, subMonths, isAfter, isBefore } from "date-fns";
import {
  adminOrdersData,
  calculateAdminSummary,
} from "../data/employeesActivityData";
import { IAdmin } from "../../admins/types/admin.types";
import AdminDetailsCard from "./AdminDetailsCard";
import StatsCards from "./StatCards";
import FiltersSection from "./FilterSection";
import FinancialSummary from "./FinancialSummarySection";
import OrdersTable from "./OrdersTable";

export default function EmployeesActivityPage({
  adminDetails,
}: {
  adminDetails: IAdmin;
}) {
  // State management
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<{
    from: Date | undefined;
    to: Date | undefined;
  }>({
    from: undefined,
    to: undefined,
  });
  const [quickFilter, setQuickFilter] = useState<string>("all");

  // Quick date filters
  const applyQuickFilter = (filter: string) => {
    const now = new Date();
    setQuickFilter(filter);

    switch (filter) {
      case "week":
        setDateRange({ from: subWeeks(now, 1), to: now });
        break;
      case "month":
        setDateRange({ from: subMonths(now, 1), to: now });
        break;
      case "all":
      default:
        setDateRange({ from: undefined, to: undefined });
        break;
    }
  };

  // Filter orders based on criteria
  const filteredOrders = useMemo(() => {
    let filtered = adminOrdersData.filter((order) => {
      // Status filter
      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      // Payment filter
      const matchesPayment =
        paymentFilter === "all" || order.paymentStatus === paymentFilter;

      // Date range filter
      const orderDate = new Date(order.orderDate);
      const matchesDateRange =
        (!dateRange.from || isAfter(orderDate, dateRange.from)) &&
        (!dateRange.to || isBefore(orderDate, dateRange.to));

      return matchesStatus && matchesPayment && matchesDateRange;
    });

    return filtered;
  }, [statusFilter, paymentFilter, dateRange]);

  // Calculate summary for filtered data
  const summary = calculateAdminSummary(filteredOrders);

  if (!adminDetails) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Admin not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AdminDetailsCard adminDetails={adminDetails} />

      {/* Stats Cards */}
      <StatsCards summary={summary} />

      <FiltersSection
        quickFilter={quickFilter}
        applyQuickFilter={applyQuickFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        paymentFilter={paymentFilter}
        setPaymentFilter={setPaymentFilter}
      />
      <OrdersTable
        orders={filteredOrders}
        totalOrders={adminOrdersData.length}
      />

      <FinancialSummary summary={summary} />
    </div>
  );
}
