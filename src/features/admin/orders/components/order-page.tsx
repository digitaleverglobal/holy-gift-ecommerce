"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { OrderFilters as OrderFiltersType } from "../types/order";
import { mockOrders, mockOrderStats, mockQuickActionData } from "../data/order";
import { OrderStat } from "./order-stats";
import { OrderFilter } from "./order-filter";
import { QuickActions } from "./quick-actions";
import { OrderTable } from "./order-table";

const ITEMS_PER_PAGE = 10;

export default function OrdersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  const [filters, setFilters] = useState<OrderFiltersType>({
    orderCreatedAt: "max",
    courierSubmittedAt: "max",
    statusAddedAt: "max",
    noteAddedAt: "max",
    employee: "all",
    status: "all",
    employeeAction: "all",
    orderSource: "",
    orderTag: "all",
    courier: "all",
    courierStatus: "all",
    courierSuccessRate: "all",
    courierCharged: "all",
    productList: "all",
    district: "all",
    paymentStatus: "all",
    website: "all",
    printStatus: "all",
    search: "",
  });

  // Mock filtering logic (in real app, this would be API calls)
  const filteredOrders = mockOrders.filter((order) => {
    if (filters.status !== "all" && order.status !== filters.status) {
      return false;
    }
    if (
      filters.employee !== "all" &&
      order.assignedEmployee !== filters.employee
    ) {
      return false;
    }
    if (filters.courier !== "all" && order.courier.name !== filters.courier) {
      return false;
    }
    if (
      filters.paymentStatus !== "all" &&
      order.paymentStatus !== filters.paymentStatus
    ) {
      return false;
    }
    if (
      searchQuery &&
      !order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !order.customerPhone.includes(searchQuery) &&
      !order.invoiceId.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleFiltersChange = (newFilters: OrderFiltersType) => {
    setFilters(newFilters);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters({
      orderCreatedAt: "max",
      courierSubmittedAt: "max",
      statusAddedAt: "max",
      noteAddedAt: "max",
      employee: "all",
      status: "all",
      employeeAction: "all",
      orderSource: "",
      orderTag: "all",
      courier: "all",
      courierStatus: "all",
      courierSuccessRate: "all",
      courierCharged: "all",
      productList: "all",
      district: "all",
      paymentStatus: "all",
      website: "all",
      printStatus: "all",
      search: "",
    });
    setCurrentPage(1);
    setSearchQuery("");
  };

  return (
    <div className="min-h-screen bg-gray-50 ">
      <div className="mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Orders</h1>
            <p className="text-gray-600 mt-1">Manage and track your orders</p>
          </div>
        </div>

        {/* Stats Cards */}
        <OrderStat stats={mockOrderStats} />

        {/* Filters */}
        <OrderFilter
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onReset={handleReset}
        />

        {/* Quick Actions */}
        <QuickActions
          data={mockQuickActionData}
          selectedStatus={filters.status}
        />

        {/* Order Table */}
        <OrderTable
          orders={paginatedOrders}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredOrders.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      </div>
    </div>
  );
}
